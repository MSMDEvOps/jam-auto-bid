-- ==========================================
-- USER PROFILE ENHANCEMENT SCHEMA
-- ==========================================

-- 1. ADD VIEW TRACKING TO ADVERTISEMENTS
-- Add view_count to vehicles
alter table vehicles 
add column if not exists view_count integer default 0;

-- Add view_count to parts
alter table parts 
add column if not exists view_count integer default 0;

-- 2. CREATE FAVORITES / WATCHLIST TABLE
create table if not exists favorites (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) not null,
  item_id uuid not null, -- Can be vehicle__id or part_id
  item_type text check (item_type in ('vehicle', 'part')) not null,
  created_at timestamptz default now(),
  unique(user_id, item_id, item_type) -- Prevent duplicate favorites
);

alter table favorites enable row level security;

-- Policies for Favorites
drop policy if exists "Users view own favorites" on favorites;
create policy "Users view own favorites" on favorites for select using (auth.uid() = user_id);

drop policy if exists "Users manage own favorites" on favorites;
create policy "Users manage own favorites" on favorites for all using (auth.uid() = user_id);

-- 3. RPC FUNCTION: INCREMENT VIEW COUNT
-- Allows incrementing without giving full update access to the user
create or replace function increment_view_count(p_item_id uuid, p_item_type text)
returns void as $$
begin
  if p_item_type = 'vehicle' then
    update vehicles set view_count = view_count + 1 where id = p_item_id;
  elsif p_item_type = 'part' then
    update parts set view_count = view_count + 1 where id = p_item_id;
  end if;
end;
$$ language plpgsql security definer;

-- 4. RPC FUNCTION: GET USER STATS
-- Efficiently fetch profile stats in one call
create or replace function get_user_profile_stats(p_user_id uuid)
returns json as $$
declare
  total_vehicles int;
  total_parts int;
  vehicle_views int;
  part_views int;
  total_sold int;
begin
  -- Count active/pending ads
  select count(*) into total_vehicles from vehicles where seller_id = p_user_id;
  select count(*) into total_parts from parts where seller_id = p_user_id;
  
  -- Sum views
  select coalesce(sum(view_count), 0) into vehicle_views from vehicles where seller_id = p_user_id;
  select coalesce(sum(view_count), 0) into part_views from parts where seller_id = p_user_id;
  
  -- Count Sold
  select count(*) into total_sold from vehicles where seller_id = p_user_id and status = 'sold';
  -- (Assuming parts can be sold too, if we add 'sold' status to parts later)
  
  return json_build_object(
    'total_ads', total_vehicles + total_parts,
    'total_views', vehicle_views + part_views,
    'items_sold', total_sold
  );
end;
$$ language plpgsql security definer;

-- Notify pgrst to reload schema cache
NOTIFY pgrst, 'reload config';
