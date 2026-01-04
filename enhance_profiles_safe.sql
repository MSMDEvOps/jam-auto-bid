-- ENHANCE PROFILES FOR BUSINESS ACCOUNTS
-- Part 1: Table Schema Updates (Run this first)

ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS account_type text DEFAULT 'personal' CHECK (account_type IN ('personal', 'business')),
ADD COLUMN IF NOT EXISTS business_name text,
ADD COLUMN IF NOT EXISTS business_reg_type text,
ADD COLUMN IF NOT EXISTS documents jsonb DEFAULT '{}'::jsonb;

-- Comment: Created columns for Business Name, Registration Type, and Document Links.
