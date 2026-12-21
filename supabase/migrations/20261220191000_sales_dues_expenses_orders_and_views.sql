-- Baseline Migration 2: Daily Sales, Customer Dues, Expenses, Pending Orders, Indexes & Views
-- Idempotent DDL matching the live Supabase PostgreSQL schema.

CREATE TABLE IF NOT EXISTS public.daily_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  amount numeric(12, 2) NOT NULL,
  discount numeric(12, 2) DEFAULT 0,
  description text,
  cart_items jsonb DEFAULT '[]'::jsonb,
  is_credit boolean DEFAULT false,
  is_account_settlement boolean DEFAULT false,
  user_id text DEFAULT 'system'::text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_daily_sales_created_at
  ON public.daily_sales USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_daily_sales_customer_id
  ON public.daily_sales USING btree (customer_id);
CREATE INDEX IF NOT EXISTS idx_daily_sales_is_credit
  ON public.daily_sales USING btree (is_credit);

CREATE TABLE IF NOT EXISTS public.customer_dues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES public.customers(id) ON DELETE CASCADE,
  amount numeric(12, 2) NOT NULL,
  status text DEFAULT 'Pending'::text,
  type text,
  description text,
  is_pos_arrears boolean DEFAULT true,
  linked_sale_id uuid REFERENCES public.daily_sales(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_dues_created_at
  ON public.customer_dues USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_dues_customer_id
  ON public.customer_dues USING btree (customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_dues_status
  ON public.customer_dues USING btree (status);

CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  amount numeric(12, 2) NOT NULL,
  category text NOT NULL,
  note text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_expenses_category
  ON public.expenses USING btree (category);
CREATE INDEX IF NOT EXISTS idx_expenses_created_at
  ON public.expenses USING btree (created_at DESC);

CREATE TABLE IF NOT EXISTS public.pending_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  note text,
  items jsonb DEFAULT '[]'::jsonb,
  total_amount numeric(12, 2) NOT NULL,
  discount numeric(12, 2) DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Views joining customer details for fast reads
CREATE OR REPLACE VIEW public.view_daily_sales AS
SELECT
  s.id,
  s.amount,
  s.discount,
  s.description,
  s.cart_items,
  s.is_credit,
  s.is_account_settlement,
  s.user_id,
  s.created_at,
  s.customer_id,
  c.name AS customer_name,
  c.phone AS customer_phone,
  c.area AS customer_area
FROM public.daily_sales s
LEFT JOIN public.customers c ON s.customer_id = c.id;

CREATE OR REPLACE VIEW public.view_customer_dues AS
SELECT
  d.id,
  d.amount,
  d.status,
  d.type,
  d.description,
  d.is_pos_arrears,
  d.linked_sale_id,
  d.created_at,
  d.customer_id,
  c.name AS customer_name,
  c.phone AS customer_phone,
  c.area AS customer_area
FROM public.customer_dues d
LEFT JOIN public.customers c ON d.customer_id = c.id;
