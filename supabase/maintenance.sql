-- HireDriver V1 manual maintenance helpers.
-- Review each statement before running. Execute from Supabase SQL Editor as an administrator.

-- 1) Preview route-location rows older than the 180-day pilot baseline.
select
  count(*) as deletable_location_rows,
  min(recorded_at) as oldest_recorded_at,
  max(recorded_at) as newest_recorded_at
from public.trip_locations location
where location.recorded_at < now() - interval '180 days'
  and not exists (
    select 1
    from public.incidents incident
    where incident.trip_id = location.trip_id
  );

-- 2) Delete old route-location rows only when the trip has no incident record.
-- Uncomment only after reviewing the preview above and confirming the retention policy.
-- delete from public.trip_locations location
-- where location.recorded_at < now() - interval '180 days'
--   and not exists (
--     select 1
--     from public.incidents incident
--     where incident.trip_id = location.trip_id
--   );

-- 3) Find accounts that remain online even though they have an active assignment.
select profile.id, profile.full_name, profile.is_available, trip.id as trip_id, trip.status
from public.profiles profile
join public.trips trip on trip.driver_id = profile.id
where profile.role = 'driver'
  and profile.is_available = true
  and trip.status in (
    'driver_assigned', 'driver_en_route', 'driver_arrived',
    'vehicle_check', 'trip_in_progress', 'disputed'
  );

-- 4) Force those inconsistent drivers offline if the preview above returns rows.
-- update public.profiles profile
-- set is_available = false
-- where exists (
--   select 1 from public.trips trip
--   where trip.driver_id = profile.id
--     and trip.status in (
--       'driver_assigned', 'driver_en_route', 'driver_arrived',
--       'vehicle_check', 'trip_in_progress', 'disputed'
--     )
-- );
