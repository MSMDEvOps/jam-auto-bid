-- ===================================================
-- UPDATE ADMIN STATS FUNCTION
-- Run this to include pending counts in the dashboard metrics.
-- ===================================================

create or replace function get_admin_stats()
returns json as $$
declare
  total_users int;
  total_vehicles int;
  total_parts int;
  active_auctions int;
  total_messages int;
  pending_vehicles int;
  pending_parts int;
begin
  -- Existing Counters
  select count(*) into total_users from profiles;
  select count(*) into total_vehicles from vehicles where status = 'approved'; -- Changed to 'approved' to be precise
  select count(*) into total_parts from parts where status = 'approved';
  select count(*) into active_auctions from vehicles where is_auction = true and status = 'approved';
  select count(*) into total_messages from messages;
  
  -- NEW: Pending Counters
  select count(*) into pending_vehicles from vehicles where status = 'pending';
  select count(*) into pending_parts from parts where status = 'pending';
  
  return json_build_object(
    'total_users', total_users,
    'total_vehicles', total_vehicles,
    'total_parts', total_parts,
    'active_auctions', active_auctions,
    'total_messages', total_messages,
    'pending_vehicles', pending_vehicles,
    'pending_parts', pending_parts
  );
end;
$$ language plpgsql security definer;
