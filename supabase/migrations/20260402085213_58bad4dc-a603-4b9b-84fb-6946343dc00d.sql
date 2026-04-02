ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS stripe_invoice_id text,
  ADD COLUMN IF NOT EXISTS amount_excl_vat numeric(10,2),
  ADD COLUMN IF NOT EXISTS vat_amount numeric(10,2);