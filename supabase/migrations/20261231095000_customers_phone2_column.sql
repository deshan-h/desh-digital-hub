-- Add secondary phone number column to customers table
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS phone_2 text DEFAULT '';

-- Reload PostgREST schema cache so API requests immediately recognize phone_2
NOTIFY pgrst, 'reload schema';
