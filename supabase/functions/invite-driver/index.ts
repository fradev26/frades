import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface InviteDriverRequest {
  email: string;
  fullName: string;
  phone?: string;
  licenseNumber?: string;
  vehicleId?: string;
  password: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify admin authorization
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the caller is an admin
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    
    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: claimsError } = await callerClient.auth.getClaims(token);
    
    if (claimsError || !claims?.claims?.sub) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const callerId = claims.claims.sub;
    
    // Check if caller has admin role
    const { data: adminCheck, error: adminError } = await callerClient
      .from("user_roles")
      .select("role")
      .eq("user_id", callerId)
      .eq("role", "admin")
      .single();

    if (adminError || !adminCheck) {
      console.log("Admin check failed:", adminError);
      return new Response(
        JSON.stringify({ error: "Only admins can create drivers" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create admin client with service role key
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const body: InviteDriverRequest = await req.json();
    const { email, fullName, phone, licenseNumber, vehicleId, password } = body;

    if (!email || !fullName || !password) {
      return new Response(
        JSON.stringify({ error: "Email, fullName and password are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (password.length < 6) {
      return new Response(
        JSON.stringify({ error: "Password must be at least 6 characters" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Creating driver:", email);

    // Check if user already exists
    const { data: existingUsers, error: listError } =
      await supabaseAdmin.auth.admin.listUsers();

    if (listError) {
      console.error("Error listing users:", listError);
      throw listError;
    }

    const existingUser = existingUsers.users.find(
      (user) => user.email?.toLowerCase() === email.toLowerCase()
    );

    let userId: string;

    if (existingUser) {
      console.log("User already exists, adding driver role");
      userId = existingUser.id;
      
      // Check if already a driver
      const { data: existingDriver } = await supabaseAdmin
        .from("drivers")
        .select("id")
        .eq("profile_id", userId)
        .single();

      if (existingDriver) {
        return new Response(
          JSON.stringify({ error: "This user is already a driver" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else {
      // Create new user with password (email auto-confirmed)
      console.log("Creating new user with password...");
      
      const { data: createData, error: createError } =
        await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName,
          },
        });

      if (createError) {
        console.error("Error creating user:", createError);
        throw createError;
      }

      userId = createData.user.id;
      console.log("User created with ID:", userId);

      // Update profile with additional info
      const { error: profileError } = await supabaseAdmin
        .from("profiles")
        .update({
          full_name: fullName,
          phone: phone || null,
        })
        .eq("id", userId);

      if (profileError) {
        console.error("Error updating profile:", profileError);
        // Non-fatal, profile might be created by trigger
      }
    }

    // Check if driver role already exists
    const { data: existingRole } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "driver")
      .single();

    if (!existingRole) {
      // Add driver role
      const { error: roleError } = await supabaseAdmin
        .from("user_roles")
        .insert({
          user_id: userId,
          role: "driver",
          assigned_by: callerId,
        });

      if (roleError) {
        console.error("Error adding driver role:", roleError);
        throw roleError;
      }
      console.log("Driver role added");
    }

    // Create driver record
    const { data: newDriver, error: driverError } = await supabaseAdmin
      .from("drivers")
      .insert({
        profile_id: userId,
        license_number: licenseNumber || null,
        vehicle_id: vehicleId || null,
        status: "offline",
      })
      .select()
      .single();

    if (driverError) {
      console.error("Error creating driver record:", driverError);
      throw driverError;
    }

    console.log("Driver record created:", newDriver.id);

    return new Response(
      JSON.stringify({
        success: true,
        message: existingUser
          ? "Existing user has been made a driver"
          : "Driver account created successfully",
        driverId: newDriver.id,
        userId: userId,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error in invite-driver function:", error);
    return new Response(
      JSON.stringify({
        error: errorMessage,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
