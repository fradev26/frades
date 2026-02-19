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

    const body = await req.json().catch(() => ({}));
    const now = new Date();
    const targetYear = body.year ?? now.getFullYear();
    const targetMonth = body.month ?? now.getMonth();
    
    const invoiceDate = body.month !== undefined 
      ? new Date(targetYear, targetMonth, 1)
      : new Date(targetYear, now.getMonth() - 1, 1);
    
    const periodStart = new Date(invoiceDate.getFullYear(), invoiceDate.getMonth(), 1);
    const periodEnd = new Date(invoiceDate.getFullYear(), invoiceDate.getMonth() + 1, 0);

    console.log(`Generating invoices for ${periodStart.toISOString()} to ${periodEnd.toISOString()}`);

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

    for (const [customerId, customerRides] of byCustomer) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, company_name, email, billing_address, company_vat")
        .eq("id", customerId)
        .single();

      const totalAmount = customerRides.reduce((sum, r) => sum + (r.price || 0) + (r.waiting_cost || 0), 0);
      
      const monthStr = String(periodStart.getMonth() + 1).padStart(2, "0");
      const yearStr = String(periodStart.getFullYear());
      
      const { count } = await supabase
        .from("invoices")
        .select("id", { count: "exact", head: true })
        .like("invoice_number", `FRADES-${yearStr}${monthStr}-%`);
      
      const seqNum = String((count || 0) + 1).padStart(3, "0");
      const invoiceNumber = `FRADES-${yearStr}${monthStr}-${seqNum}`;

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

      // Generate PDF content as HTML → stored as HTML for now
      const pdfHtml = generateInvoiceHtml({
        invoiceNumber,
        profile,
        customerRides,
        totalAmount,
        periodStart,
        periodEnd,
        dueDate,
      });

      // Store PDF (HTML) in storage
      const filePath = `${customerId}/${invoiceNumber}.html`;
      const { error: uploadError } = await supabase.storage
        .from("invoices")
        .upload(filePath, new Blob([pdfHtml], { type: "text/html" }), {
          contentType: "text/html",
          upsert: true,
        });

      if (uploadError) {
        console.error(`Error uploading invoice PDF:`, uploadError);
      }

      // Get signed URL (valid 365 days)
      const { data: urlData } = await supabase.storage
        .from("invoices")
        .createSignedUrl(filePath, 365 * 24 * 60 * 60);

      const pdfUrl = urlData?.signedUrl || null;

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
          pdf_url: pdfUrl,
        })
        .select()
        .single();

      if (invoiceError) {
        console.error(`Error creating invoice for ${customerId}:`, invoiceError);
        continue;
      }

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
        pdfUrl,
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

function formatDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

function formatCurrency(amount: number): string {
  return `€${amount.toFixed(2).replace(".", ",")}`;
}

interface InvoiceData {
  invoiceNumber: string;
  profile: any;
  customerRides: any[];
  totalAmount: number;
  periodStart: Date;
  periodEnd: Date;
  dueDate: Date;
}

function generateInvoiceHtml(data: InvoiceData): string {
  const { invoiceNumber, profile, customerRides, totalAmount, periodStart, periodEnd, dueDate } = data;
  const btwRate = 0.06; // 6% BTW for passenger transport in Belgium
  const netAmount = totalAmount / (1 + btwRate);
  const btwAmount = totalAmount - netAmount;
  const totalDiscount = customerRides.reduce((sum, r) => sum + (r.corporate_discount_applied || 0), 0);

  const rideRows = customerRides.map((r, i) => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${i + 1}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${formatDate(new Date(r.pickup_time))}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${getRideTypeLabel(r.ride_type)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${r.pickup_location}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;">${r.dropoff_location}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${r.corporate_discount_applied > 0 ? `-${formatCurrency(r.corporate_discount_applied)}` : "-"}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency((r.price || 0) + (r.waiting_cost || 0))}</td>
    </tr>
  `).join("");

  return `<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8">
  <title>Factuur ${invoiceNumber}</title>
  <style>
    body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #1a1a2e; margin: 0; padding: 40px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
    .logo { font-size: 28px; font-weight: 800; color: #D4AF37; letter-spacing: -0.5px; }
    .logo span { color: #1a1a2e; }
    .invoice-title { font-size: 32px; font-weight: 700; color: #1a1a2e; text-align: right; }
    .invoice-number { font-size: 14px; color: #6b7280; text-align: right; }
    .info-grid { display: flex; justify-content: space-between; margin-bottom: 32px; }
    .info-block h3 { font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #9ca3af; margin: 0 0 8px; }
    .info-block p { margin: 2px 0; font-size: 14px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th { background: #1a1a2e; color: #fff; padding: 10px 12px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    th:last-child, th:nth-child(6) { text-align: right; }
    .totals { margin-left: auto; width: 300px; }
    .totals tr td { padding: 6px 12px; font-size: 14px; }
    .totals tr.total td { font-weight: 700; font-size: 18px; border-top: 2px solid #1a1a2e; padding-top: 12px; }
    .footer { margin-top: 48px; padding-top: 24px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #9ca3af; text-align: center; }
    .badge { display: inline-block; background: #D4AF37; color: #1a1a2e; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">FRADES<span>.</span></div>
      <p style="font-size:12px;color:#6b7280;margin:4px 0;">Premium Chauffeursdiensten</p>
      <p style="font-size:12px;color:#6b7280;margin:2px 0;">BTW: BE0123.456.789</p>
    </div>
    <div>
      <div class="invoice-title">FACTUUR</div>
      <div class="invoice-number">${invoiceNumber}</div>
    </div>
  </div>

  <div class="info-grid">
    <div class="info-block">
      <h3>Klantgegevens</h3>
      <p><strong>${profile?.company_name || profile?.full_name || "Klant"}</strong></p>
      ${profile?.full_name && profile?.company_name ? `<p>${profile.full_name}</p>` : ""}
      ${profile?.billing_address ? `<p>${profile.billing_address}</p>` : ""}
      ${profile?.company_vat ? `<p>BTW: ${profile.company_vat}</p>` : ""}
      ${profile?.email ? `<p>${profile.email}</p>` : ""}
    </div>
    <div class="info-block" style="text-align:right;">
      <h3>Factuurdetails</h3>
      <p>Factuurdatum: <strong>${formatDate(periodEnd)}</strong></p>
      <p>Vervaldatum: <strong>${formatDate(dueDate)}</strong></p>
      <p>Periode: ${formatDate(periodStart)} - ${formatDate(periodEnd)}</p>
      <p>Ritten: <span class="badge">${customerRides.length}</span></p>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Datum</th>
        <th>Type</th>
        <th>Ophalen</th>
        <th>Bestemming</th>
        <th style="text-align:right;">Korting</th>
        <th style="text-align:right;">Bedrag</th>
      </tr>
    </thead>
    <tbody>
      ${rideRows}
    </tbody>
  </table>

  <table class="totals">
    <tr>
      <td>Subtotaal excl. BTW</td>
      <td style="text-align:right;">${formatCurrency(netAmount)}</td>
    </tr>
    ${totalDiscount > 0 ? `<tr>
      <td style="color:#D4AF37;">Corporate Premium korting</td>
      <td style="text-align:right;color:#D4AF37;">-${formatCurrency(totalDiscount)}</td>
    </tr>` : ""}
    <tr>
      <td>BTW (6%)</td>
      <td style="text-align:right;">${formatCurrency(btwAmount)}</td>
    </tr>
    <tr class="total">
      <td>Totaal incl. BTW</td>
      <td style="text-align:right;">${formatCurrency(totalAmount)}</td>
    </tr>
  </table>

  <div class="footer">
    <p>FRADES Premium Chauffeursdiensten | info@frades.be | +32 (0)9 123 45 67</p>
    <p>Gelieve te betalen binnen 30 dagen op rekeningnummer BE00 0000 0000 0000 met vermelding "${invoiceNumber}"</p>
  </div>
</body>
</html>`;
}
