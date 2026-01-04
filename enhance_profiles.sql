-- ENHANCE PROFILES FOR BUSINESS ACCOUNTS
-- 1. Add new columns to profiles
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS account_type text DEFAULT 'personal' CHECK (account_type IN ('personal', 'business')),
ADD COLUMN IF NOT EXISTS business_name text,
ADD COLUMN IF NOT EXISTS business_reg_type text, -- 'LLC', 'Sole Trader', 'Registered Company'
ADD COLUMN IF NOT EXISTS documents jsonb DEFAULT '{}'::jsonb; -- Stores { "registration_url": "...", "officer_id_url": "..." }

-- 2. CREATE PRIVATE STORAGE BUCKET
INSERT INTO storage.buckets (id, name, public) 
VALUES ('private_documents', 'private_documents', false)
ON CONFLICT (id) DO NOTHING;

-- 3. RLS POLICIES FOR PRIVATE DOCUMENTS
-- Enable RLS
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Allow Users to Upload (INSERT) to their own folder
DROP POLICY IF EXISTS "Users can upload own documents" ON storage.objects;
CREATE POLICY "Users can upload own documents" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'private_documents' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Allow Users to View (SELECT) their own documents
DROP POLICY IF EXISTS "Users can view own documents" ON storage.objects;
CREATE POLICY "Users can view own documents" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'private_documents' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Allow Admins to View ALL documents
-- (Requires is_admin function from previous schema)
DROP POLICY IF EXISTS "Admins can view all documents" ON storage.objects;
CREATE POLICY "Admins can view all documents" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'private_documents' AND is_admin());
