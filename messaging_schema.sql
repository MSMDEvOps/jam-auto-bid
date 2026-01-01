-- 1. Add Push Token & Media Columns
alter table profiles add column if not exists expo_push_token text;

-- 2. Create Conversations Table
create table if not exists conversations (
  id uuid default uuid_generate_v4() primary key,
  participant_a uuid references profiles(id) not null,
  participant_b uuid references profiles(id) not null,
  subject_id uuid, -- Link to vehicle_id or part_id
  subject_type text check (subject_type in ('vehicle', 'part')),
  last_message text,
  updated_at timestamptz default now()
);

-- Index for fast lookup by user
create index if not exists idx_conversations_participants on conversations(participant_a, participant_b);

-- 3. Modify Messages Table (Add link & Media)
alter table messages drop column if exists vehicle_id; -- Cleanup old column if exists
alter table messages add column if not exists conversation_id uuid references conversations(id);
alter table messages add column if not exists attachment_url text;
alter table messages add column if not exists attachment_type text check (attachment_type in ('image', 'document', 'video'));

-- 4. Enable RLS on Conversations
alter table conversations enable row level security;

drop policy if exists "Users view own conversations" on conversations;
create policy "Users view own conversations"
  on conversations for select
  using (auth.uid() = participant_a or auth.uid() = participant_b);

drop policy if exists "Users insert own conversations" on conversations;
create policy "Users insert own conversations"
  on conversations for insert
  with check (auth.uid() = participant_a or auth.uid() = participant_b);

-- 5. Trigger to Update Conversation on New Message
create or replace function update_conversation_timestamp()
returns trigger as $$
begin
  update conversations
  set 
    -- If attachment present and no text, show [Image]
    last_message = case 
        when new.content is null or length(new.content) = 0 then '[Attachment]'
        else left(new.content, 50) 
    end,
    updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_conv_on_msg on messages;
create trigger update_conv_on_msg
after insert on messages
for each row execute function update_conversation_timestamp();

-- 6. Helper Function: Get or Create Conversation
alter table conversations drop constraint if exists unique_conversation_subject;
alter table conversations add constraint unique_conversation_subject 
  unique (participant_a, participant_b, subject_id, subject_type);

-- 7. STORAGE: Chat Attachments
insert into storage.buckets (id, name, public) 
values ('chat-attachments', 'chat-attachments', true) 
on conflict (id) do nothing;

-- Storage Policies
drop policy if exists "Chat Public Read" on storage.objects;
create policy "Chat Public Read" on storage.objects for select
using ( bucket_id = 'chat-attachments' ); -- Ideally we restrict this, but for MVP Public-Read is easier

drop policy if exists "Chat Auth Upload" on storage.objects;
create policy "Chat Auth Upload" on storage.objects for insert
with check ( bucket_id = 'chat-attachments' and auth.role() = 'authenticated' );
