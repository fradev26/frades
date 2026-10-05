ALTER TABLE public.monthly_external_revenue
  ADD COLUMN start_month date,
  ADD COLUMN end_month date;

UPDATE public.monthly_external_revenue
SET start_month = month, end_month = month;

ALTER TABLE public.monthly_external_revenue
  ALTER COLUMN start_month SET NOT NULL,
  ALTER COLUMN end_month SET NOT NULL,
  ALTER COLUMN month DROP NOT NULL,
  ADD CONSTRAINT external_revenue_months_first_day
    CHECK (EXTRACT(DAY FROM start_month) = 1 AND EXTRACT(DAY FROM end_month) = 1),
  ADD CONSTRAINT external_revenue_end_after_start
    CHECK (end_month >= start_month);

COMMENT ON COLUMN public.monthly_external_revenue.month IS 'DEPRECATED: vervangen door start_month/end_month (periode i.p.v. per maand)';

CREATE INDEX idx_monthly_external_revenue_period ON public.monthly_external_revenue (start_month, end_month, driver_id);