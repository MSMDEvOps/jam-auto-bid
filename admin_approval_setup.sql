-- ===================================================
-- ADMIN APPROVAL WORKFLOW SETUP
-- Run this script to secure "Pending" items and enable Admin features.
-- ===================================================

-- 1. Helper Function: is_admin()
-- Ensures we can easily check admin status in policies
create or replace function is_admin()
returns boolean as $$
begin
  return exists (
    select 1 from profiles
    where id = auth.uid() and role = 'admin'
  );
end;
$$ language plpgsql security definer;

-- ===================================================
-- VEHICLES TABLE SECURITY
-- ===================================================

-- Disable RLS momentarily to reset policies
alter table vehicles enable row level security;

-- DROP OLD POLICIES (Clean Slate)
drop policy if exists "Everyone can view vehicles." on vehicles;
drop policy if exists "Vehicle Public Read" on vehicles;
drop policy if exists "Auth users create vehicles." on vehicles;
drop policy if exists "Users manage own vehicles." on vehicles;
drop policy if exists "Admins manage all vehicles." on vehicles;

-- NEW POLICIES

-- 1. Public Read: ONLY 'approved' items
create policy "Public view approved vehicles"
on vehicles for select
using ( 
  status = 'approved' 
  or auth.uid() = seller_id  -- Own pending items
  or is_admin()              -- Admins see everything
);

-- 2. Insert: Authenticated users
create policy "Auth users create vehicles"
on vehicles for insert
with check ( auth.role() = 'authenticated' );

-- 3. Update: Owners (own items) OR Admins
create policy "Owners and Admins update vehicles"
on vehicles for update
using ( auth.uid() = seller_id or is_admin() );

-- 4. Delete: Owners (own items) OR Admins
create policy "Owners and Admins delete vehicles"
on vehicles for delete
using ( auth.uid() = seller_id or is_admin() );


-- ===================================================
-- PARTS TABLE SECURITY
-- ===================================================

alter table parts enable row level security;

-- DROP OLD POLICIES
drop policy if exists "Everyone views parts." on parts;
drop policy if exists "Part Public Read" on parts;
drop policy if exists "Auth users list parts." on parts;
drop policy if exists "Users manage own parts." on parts;
drop policy if exists "Admins manage all parts." on parts;

-- NEW POLICIES

-- 1. Public Read: ONLY 'approved' items
create policy "Public view approved parts"
on parts for select
using ( 
  status = 'approved' 
  or auth.uid() = seller_id 
  or is_admin() 
);

-- 2. Insert
create policy "Auth users create parts"
on parts for insert
with check ( auth.role() = 'authenticated' );

-- 3. Update
create policy "Owners and Admins update parts"
on parts for update
using ( auth.uid() = seller_id or is_admin() );

-- 4. Delete
create policy "Owners and Admins delete parts"
on parts for delete
using ( auth.uid() = seller_id or is_admin() );

-- ===================================================
-- ADMIN DASHBOARD STATS
-- ===================================================

-- Function to get pending counts for the dashboard badges
create or replace function get_admin_pending_counts()
returns json as $$
declare
  pending_vehicles int;
  pending_parts int;
begin
  select count(*) into pending_vehicles from vehicles where status = 'pending';
  select count(*) into pending_parts from parts where status = 'pending';
  
  return json_build_object(
    'vehicles', pending_vehicles,
    'parts', pending_parts,
    'total', pending_vehicles + pending_parts
  );
end;
$$ language plpgsql security definer;
