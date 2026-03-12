import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Niet ingelogd" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonClient = createClient(supabaseUrl, anonKey);
    const { data: { user: caller }, error: authError } = await anonClient.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authError || !caller) {
      return new Response(JSON.stringify({ error: "Ongeldige sessie" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify caller is a business account owner
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: callerProfile } = await supabaseAdmin
      .from("profiles")
      .select("is_business_account")
      .eq("id", caller.id)
      .single();

    if (!callerProfile?.is_business_account) {
      return new Response(JSON.stringify({ error: "Alleen zakelijke accounts kunnen medewerkers uitnodigen" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { email, fullName, phone } = await req.json();

    if (!email || !fullName) {
      return new Response(JSON.stringify({ error: "E-mail en naam zijn verplicht" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Generate a random temporary password (user will set their own via recovery link)
    const tempPassword = crypto.randomUUID() + "Aa1!";

    // Check if user already exists
    const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
    const existingUser = existingUsers?.users?.find(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    );

    let userId: string;

    if (existingUser) {
      userId = existingUser.id;

      // Check if already linked to this business
      const { data: existingLink } = await supabaseAdmin
        .from("business_riders")
        .select("id, status")
        .eq("business_owner_id", caller.id)
        .eq("rider_user_id", userId)
        .single();

      if (existingLink) {
        if (existingLink.status === "active") {
          return new Response(JSON.stringify({ error: "Deze medewerker is al gekoppeld" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        // Reactivate
        await supabaseAdmin
          .from("business_riders")
          .update({ status: "active" })
          .eq("id", existingLink.id);

        return new Response(JSON.stringify({ success: true, message: "Medewerker geheractiveerd" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      // Create new user with temporary password
      const { data: createData, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: { full_name: fullName, phone: phone || null },
      });

      if (createError) throw createError;
      userId = createData.user.id;

      // Update profile with phone
      if (phone) {
        await supabaseAdmin
          .from("profiles")
          .update({ phone, full_name: fullName })
          .eq("id", userId);
      }
    }

    // Ensure user has customer role (should be auto-assigned but just in case)
    const { data: existingRole } = await supabaseAdmin
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "customer")
      .single();

    if (!existingRole) {
      await supabaseAdmin.from("user_roles").insert({
        user_id: userId,
        role: "customer",
        assigned_by: caller.id,
      });
    }

    // Create business_riders link
    const { error: linkError } = await supabaseAdmin
      .from("business_riders")
      .insert({
        business_owner_id: caller.id,
        rider_user_id: userId,
        status: "active",
      });

    if (linkError) throw linkError;

    // Generate password recovery link so rider can set their own password
    const { data: linkData, error: recoveryError } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: {
        redirectTo: "https://frades.lovable.app/reset-password",
      },
    });

    const recoveryLink = linkData?.properties?.action_link || "";

    // Send invitation email via Resend
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = Deno.env.get("RESEND_FROM_EMAIL") || "noreply@frades.be";
    if (resendKey && recoveryLink) {
      try {
        // Get business company name
        const { data: ownerProfile } = await supabaseAdmin
          .from("profiles")
          .select("company_name, full_name")
          .eq("id", caller.id)
          .single();

        const companyName = ownerProfile?.company_name || ownerProfile?.full_name || "Uw bedrijf";

        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: email,
            subject: `Uitnodiging Frades Chauffeurs Service zakelijk account — ${companyName}`,
            html: `
              <h2>Welkom bij Frades Chauffeurs Service</h2>
              <p>Beste ${fullName},</p>
              <p>${companyName} heeft u uitgenodigd om ritten te boeken via hun zakelijke account.</p>
              <p>Klik op de onderstaande knop om uw wachtwoord in te stellen en aan de slag te gaan:</p>
              <p style="text-align:center;margin:24px 0;">
                <a href="${recoveryLink}" style="background:#1a1a1a;color:#fff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:bold;">
                  Wachtwoord instellen &amp; inloggen →
                </a>
              </p>
              <p>Na het instellen van uw wachtwoord heeft u direct toegang tot het boekingsportaal.</p>
              <p>Met vriendelijke groet,<br>Frades Chauffeurs Service</p>
            `,
          }),
        });
      } catch (emailErr) {
        console.error("Email sending failed (non-fatal):", emailErr);
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: "Medewerker uitgenodigd", userId }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("Error in invite-business-rider:", error);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
