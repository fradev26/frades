import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify the caller is an admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Create client with user's token to check admin role
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check admin role
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const { data: roleData } = await adminClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ error: 'Forbidden: Admin only' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { customerId } = await req.json();
    if (!customerId) {
      return new Response(JSON.stringify({ error: 'customerId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Prevent deleting yourself
    if (customerId === user.id) {
      return new Response(JSON.stringify({ error: 'Cannot delete your own account' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Delete related data in order (using service role client to bypass RLS)
    // 1. Customer preferences
    await adminClient.from('customer_preferences').delete().eq('user_id', customerId);
    
    // 2. Wallet transactions
    await adminClient.from('wallet_transactions').delete().eq('user_id', customerId);
    
    // 3. Wallet balances
    await adminClient.from('wallet_balances').delete().eq('user_id', customerId);
    
    // 4. Payment methods
    await adminClient.from('payment_methods').delete().eq('user_id', customerId);
    
    // 5. Ride ratings
    await adminClient.from('ride_ratings').delete().eq('customer_id', customerId);
    
    // 6. Ride messages for customer's rides
    const { data: customerRides } = await adminClient
      .from('rides')
      .select('id')
      .eq('customer_id', customerId);
    
    if (customerRides && customerRides.length > 0) {
      const rideIds = customerRides.map(r => r.id);
      await adminClient.from('ride_messages').delete().in('ride_id', rideIds);
    }

    // 7. Rides (nullify customer_id rather than delete to preserve driver history)
    await adminClient.from('rides').update({ customer_id: null, customer_name: 'Verwijderd', customer_email: null, customer_phone: null }).eq('customer_id', customerId);

    // 8. Email logs
    await adminClient.from('email_logs').delete().eq('user_id', customerId);

    // 9. Invoice items & invoices
    const { data: invoices } = await adminClient.from('invoices').select('id').eq('user_id', customerId);
    if (invoices && invoices.length > 0) {
      const invoiceIds = invoices.map(i => i.id);
      await adminClient.from('invoice_items').delete().in('invoice_id', invoiceIds);
    }
    await adminClient.from('invoices').delete().eq('user_id', customerId);

    // 10. User roles
    await adminClient.from('user_roles').delete().eq('user_id', customerId);

    // 11. Profile
    await adminClient.from('profiles').delete().eq('id', customerId);

    // 12. Delete auth user
    const { error: deleteAuthError } = await adminClient.auth.admin.deleteUser(customerId);
    if (deleteAuthError) {
      console.error('Error deleting auth user:', deleteAuthError);
      return new Response(JSON.stringify({ error: 'Failed to delete auth user: ' + deleteAuthError.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});