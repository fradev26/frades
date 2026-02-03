import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Create admin client with service role key
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const adminEmail = "admin@frades.be";
    const adminPassword = "admin123";

    console.log("Checking if admin user already exists...");

    // Check if user already exists
    const { data: existingUsers, error: listError } =
      await supabaseAdmin.auth.admin.listUsers();

    if (listError) {
      console.error("Error listing users:", listError);
      throw listError;
    }

    const existingAdmin = existingUsers.users.find(
      (user) => user.email === adminEmail
    );

    let userId: string;

    if (existingAdmin) {
      console.log("Admin user already exists, using existing user");
      userId = existingAdmin.id;
    } else {
      console.log("Creating new admin user...");

      // Create the admin user
      const { data: newUser, error: createError } =
        await supabaseAdmin.auth.admin.createUser({
          email: adminEmail,
          password: adminPassword,
          email_confirm: true,
          user_metadata: {
            full_name: "Admin User",
          },
        });

      if (createError) {
        console.error("Error creating user:", createError);
        throw createError;
      }

      userId = newUser.user.id;
      console.log("Admin user created with ID:", userId);
    }

    // Check existing roles for this user
    const { data: existingRoles, error: rolesCheckError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);

    if (rolesCheckError) {
      console.error("Error checking existing roles:", rolesCheckError);
      throw rolesCheckError;
    }

    const existingRoleNames = existingRoles?.map((r) => r.role) || [];
    const rolesToAdd = ["admin", "driver", "customer"].filter(
      (role) => !existingRoleNames.includes(role)
    );

    if (rolesToAdd.length > 0) {
      console.log("Adding roles:", rolesToAdd);

      // Insert all three roles
      const roleInserts = rolesToAdd.map((role) => ({
        user_id: userId,
        role: role,
      }));

      const { error: rolesError } = await supabaseAdmin
        .from("user_roles")
        .insert(roleInserts);

      if (rolesError) {
        console.error("Error inserting roles:", rolesError);
        throw rolesError;
      }

      console.log("Roles added successfully");
    } else {
      console.log("All roles already assigned");
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: existingAdmin
          ? "Admin user already existed, roles verified"
          : "Admin user created successfully",
        email: adminEmail,
        password: adminPassword,
        userId: userId,
        roles: ["admin", "driver", "customer"],
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Error in seed-admin function:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
