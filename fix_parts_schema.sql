-- Fix missing ad_type column in parts table
ALTER TABLE parts ADD COLUMN IF NOT EXISTS ad_type text DEFAULT 'direct';

-- Ensure RLS cache is cleared (Supabase sometimes caches schema)
NOTIFY pgrst, 'reload config';
