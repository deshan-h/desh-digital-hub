-- Add missing "order" column to pos_categories for category sorting & drag-and-drop ordering
ALTER TABLE public.pos_categories
  ADD COLUMN IF NOT EXISTS "order" integer NOT NULL DEFAULT 999;

-- Reload PostgREST schema cache so API requests immediately recognize "order"
NOTIFY pgrst, 'reload schema';
