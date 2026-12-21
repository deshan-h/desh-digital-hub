-- PC Repairs Schema Migration (DESH Digital Hub)
-- Safe, idempotent migration to promote intake, estimation, and final-bill fields
-- from parts_used JSONB into dedicated PostgreSQL columns and refresh view_repairs.

CREATE TABLE IF NOT EXISTS public.repairs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  device_model text NOT NULL DEFAULT 'PC',
  issue text NOT NULL DEFAULT '',
  cost numeric(12, 2) NOT NULL DEFAULT 0,
  estimated_cost numeric(12, 2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Pending',
  is_paid boolean NOT NULL DEFAULT false,
  parts_used jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Add missing dedicated PC Repair columns if they do not exist yet
ALTER TABLE public.repairs
  ADD COLUMN IF NOT EXISTS customer_email text,
  ADD COLUMN IF NOT EXISTS enable_whatsapp_updates boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS device_category text NOT NULL DEFAULT 'Laptop',
  ADD COLUMN IF NOT EXISTS brand_model text,
  ADD COLUMN IF NOT EXISTS serial_number text,
  ADD COLUMN IF NOT EXISTS security_passcode text,
  ADD COLUMN IF NOT EXISTS physical_condition text,
  ADD COLUMN IF NOT EXISTS assigned_technician text NOT NULL DEFAULT 'DESH Digital Hub',
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'Standard',
  ADD COLUMN IF NOT EXISTS repair_estimation text,
  ADD COLUMN IF NOT EXISTS repair_performed text,
  ADD COLUMN IF NOT EXISTS estimated_completion text,
  ADD COLUMN IF NOT EXISTS accessories jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS common_faults jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS advance_payment numeric(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_payment numeric(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS discount numeric(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS final_total numeric(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS profit numeric(12, 2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS warranty_days integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS calc_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Backfill existing JSONB values from parts_used into the new columns
UPDATE public.repairs
SET
  customer_email = COALESCE(customer_email, NULLIF(parts_used->>'customerEmail', '')),
  enable_whatsapp_updates = COALESCE((parts_used->>'enableWhatsappUpdates')::boolean, enable_whatsapp_updates, true),
  device_category = COALESCE(NULLIF(parts_used->>'deviceCategory', ''), device_category, 'Laptop'),
  brand_model = COALESCE(brand_model, NULLIF(parts_used->>'brandModel', '')),
  serial_number = COALESCE(serial_number, NULLIF(parts_used->>'serial', '')),
  security_passcode = COALESCE(security_passcode, NULLIF(parts_used->>'securityPasscode', '')),
  physical_condition = COALESCE(physical_condition, NULLIF(parts_used->>'physicalCondition', '')),
  assigned_technician = COALESCE(NULLIF(parts_used->>'assignedTechnician', ''), assigned_technician, 'DESH Digital Hub'),
  priority = COALESCE(NULLIF(parts_used->>'priority', ''), priority, 'Standard'),
  repair_estimation = COALESCE(repair_estimation, NULLIF(parts_used->>'repairEstimation', '')),
  repair_performed = COALESCE(repair_performed, NULLIF(parts_used->>'repairPerformed', '')),
  estimated_completion = COALESCE(estimated_completion, NULLIF(parts_used->>'estimatedCompletion', '')),
  accessories = CASE
    WHEN jsonb_typeof(parts_used->'accessories') = 'array' THEN parts_used->'accessories'
    ELSE accessories
  END,
  common_faults = CASE
    WHEN jsonb_typeof(parts_used->'commonFaults') = 'array' THEN parts_used->'commonFaults'
    ELSE common_faults
  END,
  advance_payment = COALESCE(NULLIF(parts_used->>'advancePayment', '')::numeric, advance_payment, 0),
  final_payment = COALESCE(NULLIF(parts_used->>'finalPayment', '')::numeric, final_payment, 0),
  discount = COALESCE(NULLIF(parts_used->>'discount', '')::numeric, discount, 0),
  final_total = COALESCE(NULLIF(parts_used->>'finalTotal', '')::numeric, final_total, cost, 0),
  profit = COALESCE(NULLIF(parts_used->>'profit', '')::numeric, profit, 0),
  warranty_days = COALESCE(NULLIF(parts_used->>'warrantyDays', '')::integer, warranty_days, 0),
  calc_items = CASE
    WHEN jsonb_typeof(parts_used->'calcItems') = 'array' THEN parts_used->'calcItems'
    ELSE calc_items
  END
WHERE jsonb_typeof(parts_used) = 'object';

-- Auto-update updated_at timestamp on edits
CREATE OR REPLACE FUNCTION public.set_repairs_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_repairs_updated_at ON public.repairs;
CREATE TRIGGER trg_repairs_updated_at
  BEFORE UPDATE ON public.repairs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_repairs_updated_at();

-- Recreate view_repairs so all new columns + customer_name / phone are exposed cleanly
DROP VIEW IF EXISTS public.view_repairs;
CREATE VIEW public.view_repairs
WITH (security_invoker = true) AS
SELECT
  r.*,
  c.name AS customer_name,
  c.phone AS phone
FROM public.repairs r
LEFT JOIN public.customers c ON r.customer_id = c.id;

GRANT SELECT ON public.view_repairs TO authenticated, anon;

-- Helpful indexes for filtering & sorting Repair Jobs
CREATE INDEX IF NOT EXISTS idx_repairs_customer_id ON public.repairs (customer_id);
CREATE INDEX IF NOT EXISTS idx_repairs_status_created_at ON public.repairs (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_repairs_assigned_technician ON public.repairs (assigned_technician);
