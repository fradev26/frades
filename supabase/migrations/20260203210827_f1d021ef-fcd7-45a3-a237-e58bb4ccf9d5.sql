-- Create transaction type enum
CREATE TYPE public.transaction_type AS ENUM ('topup', 'payment', 'refund');

-- Create invoice status enum
CREATE TYPE public.invoice_status AS ENUM ('pending', 'paid', 'overdue');

-- Create payment method type enum
CREATE TYPE public.payment_method_type AS ENUM ('wallet', 'stripe', 'cash', 'invoice');

-- Create invoice preference enum
CREATE TYPE public.invoice_preference_type AS ENUM ('per_ride', 'monthly');

-- ============================================
-- Table: wallet_balances
-- ============================================
CREATE TABLE public.wallet_balances (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  balance DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.wallet_balances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own wallet balance"
  ON public.wallet_balances
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "System can manage wallet balances"
  ON public.wallet_balances
  FOR ALL
  TO service_role
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_wallet_balances_updated_at
  BEFORE UPDATE ON public.wallet_balances
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- Table: wallet_transactions
-- ============================================
CREATE TABLE public.wallet_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type transaction_type NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  description TEXT,
  ride_id UUID REFERENCES public.rides(id) ON DELETE SET NULL,
  stripe_payment_intent_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions"
  ON public.wallet_transactions
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "System can manage transactions"
  ON public.wallet_transactions
  FOR ALL
  TO service_role
  USING (true);

-- ============================================
-- Table: payment_methods (saved cards)
-- ============================================
CREATE TABLE public.payment_methods (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  stripe_payment_method_id TEXT NOT NULL,
  card_brand TEXT NOT NULL,
  card_last4 TEXT NOT NULL,
  card_exp_month INTEGER NOT NULL,
  card_exp_year INTEGER NOT NULL,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own payment methods"
  ON public.payment_methods
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own payment methods"
  ON public.payment_methods
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own payment methods"
  ON public.payment_methods
  FOR DELETE
  USING (user_id = auth.uid());

CREATE POLICY "Users can update own payment methods"
  ON public.payment_methods
  FOR UPDATE
  USING (user_id = auth.uid());

-- ============================================
-- Table: invoices
-- ============================================
CREATE TABLE public.invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  invoice_number TEXT NOT NULL UNIQUE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  status invoice_status NOT NULL DEFAULT 'pending',
  due_date DATE NOT NULL,
  pdf_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own invoices"
  ON public.invoices
  FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all invoices"
  ON public.invoices
  FOR ALL
  USING (is_admin());

-- ============================================
-- Table: invoice_items
-- ============================================
CREATE TABLE public.invoice_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  ride_id UUID NOT NULL REFERENCES public.rides(id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL,
  description TEXT
);

ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own invoice items"
  ON public.invoice_items
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.invoices
      WHERE invoices.id = invoice_items.invoice_id
      AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all invoice items"
  ON public.invoice_items
  FOR ALL
  USING (is_admin());

-- ============================================
-- Extend profiles table
-- ============================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_business_account BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS invoice_preference invoice_preference_type,
  ADD COLUMN IF NOT EXISTS can_pay_cash BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS completed_rides_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;

-- ============================================
-- Extend rides table
-- ============================================
ALTER TABLE public.rides
  ADD COLUMN IF NOT EXISTS payment_method payment_method_type,
  ADD COLUMN IF NOT EXISTS wallet_amount_used DECIMAL(10, 2) DEFAULT 0;

-- ============================================
-- Trigger: Auto-update completed_rides_count and can_pay_cash
-- ============================================
CREATE OR REPLACE FUNCTION public.update_completed_rides_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    UPDATE public.profiles
    SET 
      completed_rides_count = COALESCE(completed_rides_count, 0) + 1,
      can_pay_cash = true
    WHERE id = NEW.customer_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_completed_rides
  AFTER UPDATE ON public.rides
  FOR EACH ROW
  EXECUTE FUNCTION public.update_completed_rides_count();

-- ============================================
-- Trigger: Auto-update wallet balance on transaction
-- ============================================
CREATE OR REPLACE FUNCTION public.update_wallet_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Upsert wallet balance
  INSERT INTO public.wallet_balances (user_id, balance)
  VALUES (NEW.user_id, NEW.amount)
  ON CONFLICT (user_id)
  DO UPDATE SET 
    balance = wallet_balances.balance + NEW.amount,
    updated_at = now();
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_update_wallet_balance
  AFTER INSERT ON public.wallet_transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_wallet_balance();

-- ============================================
-- Function: Create wallet for new users
-- ============================================
CREATE OR REPLACE FUNCTION public.create_wallet_for_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.wallet_balances (user_id, balance)
  VALUES (NEW.id, 0.00)
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_create_wallet
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.create_wallet_for_user();