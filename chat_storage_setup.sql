-- ===================================================
-- CHAT STORAGE SETUP
-- Creates the bucket for image attachments in messages.
-- ===================================================

-- 1. Create Bucket (if not exists)
insert into storage.buckets (id, name, public)
values ('chat-attachments', 'chat-attachments', true)
on conflict (id) do nothing;

-- 2. RLS Policies

-- Allow Authenticated users to upload (INSERT)
create policy "Authenticated users can upload chat images"
on storage.objects for insert
with check (
  bucket_id = 'chat-attachments' 
  and auth.role() = 'authenticated'
);

-- Allow Everyone to view (SELECT) - For simplicity in the chat UI
-- Ideally, we'd restrict this to participants, but Storage RLS is complex. 
-- Since file paths are random UUIDs, public read is acceptable for this MVP level.
create policy "Public can view chat images"
on storage.objects for select
using ( bucket_id = 'chat-attachments' );

-- Allow Users to delete their own uploads (optional, but good practice)
create policy "Users can delete own chat images"
on storage.objects for delete
using (
  bucket_id = 'chat-attachments' 
  and auth.uid() = owner
);
