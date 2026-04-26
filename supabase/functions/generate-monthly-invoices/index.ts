import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@17.7.0?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const BTW_RATE = 0.06;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY")!;

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const stripe = new Stripe(stripeSecretKey, { apiVersion: "2025-04-30.basil" });

    const body = await req.json().catch(() => ({}));
    const now = new Date();

    // Default: generate for previous month
    const targetDate = body.month !== undefined
      ? new Date(body.year ?? now.getFullYear(), body.month, 1)
      : new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const periodStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
    const periodEnd = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0);

    console.log(`Generating invoices for ${periodStart.toISOString()} to ${periodEnd.toISOString()}`);

    // Fetch completed rides with payment_method='invoice'
    const { data: rides, error: ridesError } = await supabase
      .from("rides")
      .select("id, customer_id, price, ride_type, pickup_location, dropoff_location, pickup_time, waiting_cost, notes")
      .eq("payment_method", "invoice")
      .gte("pickup_time", periodStart.toISOString())
      .lte("pickup_time", periodEnd.toISOString())
      .in("status", ["completed", "pending", "accepted", "in_progress"])
      .in("payment_status", ["invoiced", "pending"]);

    if (ridesError) throw ridesError;

    if (!rides || rides.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "Geen zakelijke ritten gevonden voor deze periode", invoices: [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Group by customer
    const byCustomer = new Map<string, typeof rides>();
    rides.forEach((r) => {
      if (!r.customer_id) return;
      const existing = byCustomer.get(r.customer_id) || [];
      existing.push(r);
      byCustomer.set(r.customer_id, existing);
    });

    const createdInvoices: any[] = [];
    const dueDate = new Date(periodEnd);
    dueDate.setDate(dueDate.getDate() + 30);

    // Find or create a 6% tax rate in Stripe
    const taxRate = await findOrCreateTaxRate(stripe);

    for (const [customerId, customerRides] of byCustomer) {
      // Check if invoice already exists for this period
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

      // Get profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, company_name, email, billing_address, company_vat, stripe_customer_id")
        .eq("id", customerId)
        .single();

      if (!profile?.email) {
        console.error(`No email for customer ${customerId}, skipping`);
        continue;
      }

      // Calculate totals (prices are incl. 6% BTW)
      const totalAmountInclVat = customerRides.reduce(
        (sum, r) => sum + (r.price || 0) + (r.waiting_cost || 0), 0
      );
      const amountExclVat = Math.round((totalAmountInclVat / (1 + BTW_RATE)) * 100) / 100;
      const vatAmount = Math.round((totalAmountInclVat - amountExclVat) * 100) / 100;

      // Find or create Stripe Customer
      const stripeCustomerId = await findOrCreateStripeCustomer(
        stripe, supabase, customerId, profile
      );

      // Create Stripe InvoiceItems (netto per rit)
      for (const ride of customerRides) {
        const rideTotal = (ride.price || 0) + (ride.waiting_cost || 0);
        const rideNetto = Math.round((rideTotal / (1 + BTW_RATE)) * 100); // cents

        await stripe.invoiceItems.create({
          customer: stripeCustomerId,
          amount: rideNetto,
          currency: "eur",
          description: `${getRideTypeLabel(ride.ride_type)} – ${ride.pickup_location} → ${ride.dropoff_location} (${formatDate(new Date(ride.pickup_time))})`,
          tax_rates: [taxRate.id],
        });
      }

      // Create and finalize Stripe Invoice
      const stripeInvoice = await stripe.invoices.create({
        customer: stripeCustomerId,
        collection_method: "send_invoice",
        days_until_due: 30,
        auto_advance: true,
        metadata: {
          customer_id: customerId,
          period_start: periodStart.toISOString().split("T")[0],
          period_end: periodEnd.toISOString().split("T")[0],
        },
      });

      const finalizedInvoice = await stripe.invoices.finalizeInvoice(stripeInvoice.id);

      // Send the invoice email via Stripe
      await stripe.invoices.sendInvoice(finalizedInvoice.id);

      // Generate internal invoice number
      const monthStr = String(periodStart.getMonth() + 1).padStart(2, "0");
      const yearStr = String(periodStart.getFullYear());

      const { count } = await supabase
        .from("invoices")
        .select("id", { count: "exact", head: true })
        .like("invoice_number", `FRADES-${yearStr}${monthStr}-%`);

      const seqNum = String((count || 0) + 1).padStart(3, "0");
      const invoiceNumber = `FRADES-${yearStr}${monthStr}-${seqNum}`;

      // Store in DB
      const { data: invoice, error: invoiceError } = await supabase
        .from("invoices")
        .insert({
          user_id: customerId,
          invoice_number: invoiceNumber,
          period_start: periodStart.toISOString().split("T")[0],
          period_end: periodEnd.toISOString().split("T")[0],
          total_amount: Math.round(totalAmountInclVat * 100) / 100,
          amount_excl_vat: amountExclVat,
          vat_amount: vatAmount,
          due_date: dueDate.toISOString().split("T")[0],
          status: "pending",
          stripe_invoice_id: finalizedInvoice.id,
          pdf_url: finalizedInvoice.hosted_invoice_url,
        })
        .select()
        .single();

      if (invoiceError) {
        console.error(`Error creating invoice for ${customerId}:`, invoiceError);
        continue;
      }

      // Create invoice items in DB
      const items = customerRides.map((r) => ({
        invoice_id: invoice.id,
        ride_id: r.id,
        amount: (r.price || 0) + (r.waiting_cost || 0),
        description: `${getRideTypeLabel(r.ride_type)} – ${r.pickup_location} → ${r.dropoff_location}`,
      }));

      await supabase.from("invoice_items").insert(items);

      // Mark rides as invoiced
      const rideIds = customerRides.map((r) => r.id);
      await supabase
        .from("rides")
        .update({ payment_status: "invoice_generated" })
        .in("id", rideIds);

      createdInvoices.push({
        invoiceNumber,
        customerId,
        customerName: profile?.company_name || profile?.full_name,
        totalAmount: totalAmountInclVat,
        amountExclVat,
        vatAmount,
        rideCount: customerRides.length,
        stripeInvoiceId: finalizedInvoice.id,
        hostedUrl: finalizedInvoice.hosted_invoice_url,
      });
    }

    return new Response(
      JSON.stringify({ success: true, invoices: createdInvoices }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error generating invoices:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

// --- Helper functions ---

async function findOrCreateTaxRate(stripe: Stripe): Promise<Stripe.TaxRate> {
  // Look for existing 6% BTW tax rate
  const existing = await stripe.taxRates.list({ limit: 100, active: true });
  const found = existing.data.find(
    (tr: Stripe.TaxRate) => tr.percentage === 6 && tr.inclusive === false && tr.display_name === "BTW"
  );
  if (found) return found;

  // Create new tax rate
  return await stripe.taxRates.create({
    display_name: "BTW",
    description: "BTW 6% personenvervoer België",
    percentage: 6,
    inclusive: false,
    country: "BE",
    jurisdiction: "BE",
  });
}

async function findOrCreateStripeCustomer(
  stripe: Stripe,
  supabase: any,
  customerId: string,
  profile: any
): Promise<string> {
  // If profile already has stripe_customer_id, verify and use it
  if (profile.stripe_customer_id) {
    try {
      await stripe.customers.retrieve(profile.stripe_customer_id);
      return profile.stripe_customer_id;
    } catch {
      // Customer deleted in Stripe, create new one
    }
  }

  // Search by email in Stripe
  const existing = await stripe.customers.list({ email: profile.email, limit: 1 });
  if (existing.data.length > 0) {
    const scid = existing.data[0].id;
    await supabase.from("profiles").update({ stripe_customer_id: scid }).eq("id", customerId);
    return scid;
  }

  // Create new
  const customer = await stripe.customers.create({
    email: profile.email,
    name: profile.company_name || profile.full_name || undefined,
    metadata: { supabase_user_id: customerId },
    tax_id_data: profile.company_vat
      ? [{ type: "eu_vat", value: profile.company_vat }]
      : undefined,
    address: profile.billing_address
      ? { line1: profile.billing_address, country: "BE" }
      : undefined,
  });

  // Save to profile
  await supabase.from("profiles").update({ stripe_customer_id: customer.id }).eq("id", customerId);
  return customer.id;
}

function getRideTypeLabel(type: string): string {
  switch (type) {
    case "airport": return "Luchthaven Service";
    case "executive_half": return "Executive Halve Dag";
    case "executive_full": return "Executive Volledige Dag";
    default: return "Premium Transfer";
  }
}

function formatDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}
