import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Determine the month to invoice (previous month by default, or from body)
    const body = await req.json().catch(() => ({}));
    const now = new Date();
    const targetYear = body.year ?? now.getFullYear();
    const targetMonth = body.month ?? now.getMonth(); // 0-indexed, so current month = previous if called on 1st
    
    // If no explicit month given, invoice previous month
    const invoiceDate = body.month !== undefined 
      ? new Date(targetYear, targetMonth, 1)
      : new Date(targetYear, now.getMonth() - 1, 1);
    
    const periodStart = new Date(invoiceDate.getFullYear(), invoiceDate.getMonth(), 1);
    const periodEnd = new Date(invoiceDate.getFullYear(), invoiceDate.getMonth() + 1, 0); // Last day of month

    console.log(`Generating invoices for ${periodStart.toISOString()} to ${periodEnd.toISOString()}`);

    // Find all business rides in this period that are invoiced
    const { data: rides, error: ridesError } = await supabase
      .from("rides")
      .select("id, customer_id, price, ride_type, corporate_discount_applied, pickup_location, dropoff_location, pickup_time, waiting_cost, notes")
      .eq("payment_method", "invoice")
      .eq("payment_status", "invoiced")
      .gte("pickup_time", periodStart.toISOString())
      .lte("pickup_time", periodEnd.toISOString())
      .in("status", ["completed", "pending", "accepted", "in_progress"]);

    if (ridesError) throw ridesError;

    if (!rides || rides.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "Geen zakelijke ritten gevonden voor deze periode", invoices: [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Group rides by customer
    const byCustomer = new Map<string, typeof rides>();
    rides.forEach((r) => {
      if (!r.customer_id) return;
      const existing = byCustomer.get(r.customer_id) || [];
      existing.push(r);
      byCustomer.set(r.customer_id, existing);
    });

    const createdInvoices: any[] = [];
    const dueDate = new Date(periodEnd);
    dueDate.setDate(dueDate.getDate() + 30); // 30 days payment term

    for (const [customerId, customerRides] of byCustomer) {
      // Get customer info
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, company_name, email, billing_address, company_vat")
        .eq("id", customerId)
        .single();

      const totalAmount = customerRides.reduce((sum, r) => sum + (r.price || 0) + (r.waiting_cost || 0), 0);
      
      // Generate invoice number: FRADES-YYYY-MM-NNN
      const monthStr = String(periodStart.getMonth() + 1).padStart(2, "0");
      const yearStr = String(periodStart.getFullYear());
      
      // Count existing invoices for this period to get sequence number
      const { count } = await supabase
        .from("invoices")
        .select("id", { count: "exact", head: true })
        .like("invoice_number", `FRADES-${yearStr}${monthStr}-%`);
      
      const seqNum = String((count || 0) + 1).padStart(3, "0");
      const invoiceNumber = `FRADES-${yearStr}${monthStr}-${seqNum}`;

      // Check if invoice already exists for this customer+period
      const { data: existingInvoice } = await supabase
        .from("invoices")
        .select("id")
        .eq("user_id", customerId)
        .eq("period_start", periodStart.toISOString().split("T")[0])
        .eq("period_end", periodEnd.toISOString().split("T")[0])
        .maybeSingle();

      if (existingInvoice) {
        console.log(`Invoice already exists for customer ${customerId}, skipping`);
        continue;
      }

      // Create invoice
      const { data: invoice, error: invoiceError } = await supabase
        .from("invoices")
        .insert({
          user_id: customerId,
          invoice_number: invoiceNumber,
          period_start: periodStart.toISOString().split("T")[0],
          period_end: periodEnd.toISOString().split("T")[0],
          total_amount: Math.round(totalAmount * 100) / 100,
          due_date: dueDate.toISOString().split("T")[0],
          status: "pending",
        })
        .select()
        .single();

      if (invoiceError) {
        console.error(`Error creating invoice for ${customerId}:`, invoiceError);
        continue;
      }

      // Create invoice items
      const items = customerRides.map((r) => ({
        invoice_id: invoice.id,
        ride_id: r.id,
        amount: (r.price || 0) + (r.waiting_cost || 0),
        description: `${getRideTypeLabel(r.ride_type)} - ${r.pickup_location} → ${r.dropoff_location}`,
      }));

      const { error: itemsError } = await supabase
        .from("invoice_items")
        .insert(items);

      if (itemsError) {
        console.error(`Error creating invoice items:`, itemsError);
      }

      // Update ride payment_status to 'invoice_generated'
      const rideIds = customerRides.map((r) => r.id);
      await supabase
        .from("rides")
        .update({ payment_status: "invoice_generated" })
        .in("id", rideIds);

      createdInvoices.push({
        invoiceNumber,
        customerId,
        customerName: profile?.company_name || profile?.full_name,
        totalAmount,
        rideCount: customerRides.length,
      });
    }

    return new Response(
      JSON.stringify({ success: true, invoices: createdInvoices }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error generating invoices:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function getRideTypeLabel(type: string): string {
  switch (type) {
    case "airport": return "Luchthaven Service";
    case "executive_half": return "Executive Halve Dag";
    case "executive_full": return "Executive Volledige Dag";
    default: return "Premium Transfer";
  }
}
