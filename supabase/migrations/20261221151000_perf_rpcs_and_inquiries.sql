-- Performance Migration: Indexed Inquiries Table, Atomic POS Checkout RPC & Server-Side Dashboard Metrics
-- Safe & Idempotent DDL/PLpgSQL for Supabase PostgreSQL.

-- 1. Dedicated Indexed Inquiries Table (replaces monolithic settings.customer_inquiries JSON blob)
CREATE TABLE IF NOT EXISTS public.inquiries (
  id text PRIMARY KEY,
  name text NOT NULL,
  phone text NOT NULL,
  service text NOT NULL DEFAULT 'General Inquiry'::text,
  message text NOT NULL DEFAULT ''::text,
  source text NOT NULL DEFAULT 'System Web'::text,
  status text NOT NULL DEFAULT 'new'::text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_status
  ON public.inquiries USING btree (status);
CREATE INDEX IF NOT EXISTS idx_inquiries_created_at
  ON public.inquiries USING btree (created_at DESC);

-- One-time idempotent backfill from legacy settings('customer_inquiries')
INSERT INTO public.inquiries (id, name, phone, service, message, source, status, created_at)
SELECT
  COALESCE(NULLIF(item->>'id', ''), 'inq_' || md5(item::text)),
  COALESCE(NULLIF(item->>'name', ''), 'Customer'),
  COALESCE(item->>'phone', ''),
  COALESCE(NULLIF(item->>'service', ''), 'General Inquiry'),
  COALESCE(item->>'message', ''),
  COALESCE(NULLIF(item->>'source', ''), 'System Web'),
  COALESCE(NULLIF(item->>'status', ''), 'new'),
  COALESCE(NULLIF(item->>'createdAt', '')::timestamptz, now())
FROM public.settings s,
  jsonb_array_elements(COALESCE(s.data->'items', '[]'::jsonb)) AS item
WHERE s.id = 'customer_inquiries'
  AND jsonb_typeof(COALESCE(s.data->'items', '[]'::jsonb)) = 'array'
ON CONFLICT (id) DO NOTHING;

-- 2. Single-Transaction Atomic POS Sale + Customer Upsert + Dues Recording RPC
CREATE OR REPLACE FUNCTION public.complete_pos_sale(
  p_customer_name text DEFAULT 'No Name Provided',
  p_customer_phone text DEFAULT '',
  p_sale_amount numeric DEFAULT 0,
  p_discount numeric DEFAULT 0,
  p_description text DEFAULT '',
  p_cart_items jsonb DEFAULT '[]'::jsonb,
  p_is_credit boolean DEFAULT false,
  p_is_account_settlement boolean DEFAULT false,
  p_user_id text DEFAULT 'system',
  p_pending_due_amount numeric DEFAULT 0,
  p_pending_due_description text DEFAULT '',
  p_payment_due_amount numeric DEFAULT 0,
  p_payment_due_description text DEFAULT 'Payment Received'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_clean_name text;
  v_clean_phone text;
  v_customer_id uuid := NULL;
  v_sale_id uuid := NULL;
  v_sale_row jsonb := NULL;
BEGIN
  v_clean_name := COALESCE(NULLIF(BTRIM(p_customer_name), ''), 'No Name Provided');
  v_clean_phone := BTRIM(COALESCE(p_customer_phone, ''));

  IF v_clean_name <> 'No Name Provided' THEN
    SELECT id INTO v_customer_id
    FROM public.customers
    WHERE LOWER(BTRIM(name)) = LOWER(v_clean_name)
    LIMIT 1;

    IF v_customer_id IS NULL THEN
      INSERT INTO public.customers (name, phone, area, most_visited)
      VALUES (v_clean_name, v_clean_phone, '', false)
      RETURNING id INTO v_customer_id;
    ELSIF v_clean_phone <> '' THEN
      UPDATE public.customers
      SET phone = v_clean_phone
      WHERE id = v_customer_id
        AND (phone IS NULL OR BTRIM(phone) = '');
    END IF;
  END IF;

  IF COALESCE(p_sale_amount, 0) > 0 THEN
    INSERT INTO public.daily_sales (
      customer_id,
      amount,
      discount,
      description,
      cart_items,
      is_credit,
      is_account_settlement,
      user_id
    )
    VALUES (
      v_customer_id,
      p_sale_amount,
      COALESCE(p_discount, 0),
      COALESCE(p_description, ''),
      COALESCE(p_cart_items, '[]'::jsonb),
      COALESCE(p_is_credit, false),
      COALESCE(p_is_account_settlement, false),
      COALESCE(NULLIF(p_user_id, ''), 'system')
    )
    RETURNING id, jsonb_build_object(
      'id', id,
      'customerId', customer_id,
      'customerName', v_clean_name,
      'customerPhone', v_clean_phone,
      'amount', amount,
      'discount', discount,
      'description', description,
      'cartItems', cart_items,
      'isCredit', is_credit,
      'isAccountSettlement', is_account_settlement,
      'userId', user_id,
      'timestamp', created_at,
      'createdAt', created_at
    )
    INTO v_sale_id, v_sale_row;
  END IF;

  IF COALESCE(p_pending_due_amount, 0) > 0 THEN
    INSERT INTO public.customer_dues (
      customer_id,
      amount,
      status,
      type,
      description,
      is_pos_arrears,
      linked_sale_id
    )
    VALUES (
      v_customer_id,
      p_pending_due_amount,
      'Pending',
      NULL,
      COALESCE(NULLIF(p_pending_due_description, ''), p_description, ''),
      true,
      v_sale_id
    );
  END IF;

  IF COALESCE(p_payment_due_amount, 0) > 0 THEN
    INSERT INTO public.customer_dues (
      customer_id,
      amount,
      status,
      type,
      description,
      is_pos_arrears,
      linked_sale_id
    )
    VALUES (
      v_customer_id,
      p_payment_due_amount,
      'Paid',
      'Payment',
      COALESCE(NULLIF(p_payment_due_description, ''), 'Payment Received'),
      true,
      v_sale_id
    );
  END IF;

  RETURN jsonb_build_object(
    'customerId', v_customer_id,
    'sale', v_sale_row
  );
END;
$$;

-- 3. Server-Side Dashboard Metrics Aggregation RPC
CREATE OR REPLACE FUNCTION public.get_dashboard_metrics(
  p_start_date timestamptz DEFAULT NULL,
  p_end_date timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_start timestamptz := COALESCE(p_start_date, date_trunc('month', now()));
  v_end timestamptz := COALESCE(p_end_date, now());
  v_total_sales numeric := 0;
  v_sales_count integer := 0;
  v_total_expenses numeric := 0;
  v_new_customers integer := 0;
  v_unread_inquiries integer := 0;
BEGIN
  SELECT
    COALESCE(SUM(amount), 0),
    COUNT(*)
  INTO v_total_sales, v_sales_count
  FROM public.daily_sales
  WHERE created_at >= v_start
    AND created_at <= v_end
    AND COALESCE(is_credit, false) = false;

  SELECT COALESCE(SUM(amount), 0)
  INTO v_total_expenses
  FROM public.expenses
  WHERE created_at >= v_start
    AND created_at <= v_end;

  SELECT COUNT(*)
  INTO v_new_customers
  FROM public.customers
  WHERE created_at >= v_start
    AND created_at <= v_end;

  SELECT COUNT(*)
  INTO v_unread_inquiries
  FROM public.inquiries
  WHERE status = 'new';

  RETURN jsonb_build_object(
    'totalSales', v_total_sales,
    'salesCount', v_sales_count,
    'totalExpenses', v_total_expenses,
    'netEstimate', v_total_sales - v_total_expenses,
    'newCustomers', v_new_customers,
    'unreadInquiries', v_unread_inquiries,
    'startDate', v_start,
    'endDate', v_end
  );
END;
$$;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.inquiries TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.complete_pos_sale(text, text, numeric, numeric, text, jsonb, boolean, boolean, text, numeric, text, numeric, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_dashboard_metrics(timestamptz, timestamptz) TO anon, authenticated, service_role;

