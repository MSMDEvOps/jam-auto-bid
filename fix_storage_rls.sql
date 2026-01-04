-- FIX STORAGE POLICIES
-- Run this in your Supabase SQL Editor to fix the upload error.

-- 1. Ensure Buckets Exist
insert into storage.buckets (id, name, public)
values 
  ('avatars', 'avatars', true),
  ('vehicles', 'vehicles', true),
  ('parts', 'parts', true)
on conflict (id) do nothing;

-- 2. Drop permissions to be safe (Clean Slate)
drop policy if exists "Vehicle Public Read" on storage.objects;
drop policy if exists "Auth Vehicle Upload" on storage.objects;
drop policy if exists "Owner Vehicle Manage" on storage.objects;
-- Drop policies with alternate names just in case
drop policy if exists "Vehicle images are publicly accessible." on storage.objects;
drop policy if exists "Authenticated users can upload vehicle images." on storage.objects;
drop policy if exists "Users can update their own vehicle images." on storage.objects;
drop policy if exists "Users can delete their own vehicle images." on storage.objects;


-- 3. Re-Apply Correct Policies

-- READ: Public
create policy "Vehicle Public Read" on storage.objects 
for select using ( bucket_id = 'vehicles' );

-- INSERT: Authenticated Users (Fixes the specific error you saw)
create policy "Auth Vehicle Upload" on storage.objects 
for insert with check ( bucket_id = 'vehicles' and auth.role() = 'authenticated' );

-- MANAGE: Owner only (Update/Delete)
create policy "Owner Vehicle Manage" on storage.objects 
for all using ( bucket_id = 'vehicles' and auth.uid() = owner );

-- Also fix 'parts' bucket just in case future updates use it
drop policy if exists "Part Public Read" on storage.objects;
drop policy if exists "Auth Part Upload" on storage.objects;
drop policy if exists "Owner Part Manage" on storage.objects;

create policy "Part Public Read" on storage.objects 
for select using ( bucket_id = 'parts' );

create policy "Auth Part Upload" on storage.objects 
for insert with check ( bucket_id = 'parts' and auth.role() = 'authenticated' );

create policy "Owner Part Manage" on storage.objects 
for all using ( bucket_id = 'parts' and auth.uid() = owner );
