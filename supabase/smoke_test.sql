do $$
declare
  v_missing text[] := '{}';
  v_zones integer;
  v_browser_write_policies integer;
  v_service_functions integer;
begin
  if to_regclass('public.profiles') is null then v_missing := array_append(v_missing, 'profiles'); end if;
  if to_regclass('public.driver_profiles') is null then v_missing := array_append(v_missing, 'driver_profiles'); end if;
  if to_regclass('public.vehicles') is null then v_missing := array_append(v_missing, 'vehicles'); end if;
  if to_regclass('public.trips') is null then v_missing := array_append(v_missing, 'trips'); end if;
  if to_regclass('public.trip_secrets') is null then v_missing := array_append(v_missing, 'trip_secrets'); end if;
  if to_regclass('public.payments') is null then v_missing := array_append(v_missing, 'payments'); end if;
  if to_regclass('public.driver_ledger') is null then v_missing := array_append(v_missing, 'driver_ledger'); end if;
  if to_regclass('public.trip_locations') is null then v_missing := array_append(v_missing, 'trip_locations'); end if;
  if to_regclass('public.incidents') is null then v_missing := array_append(v_missing, 'incidents'); end if;
  if to_regclass('public.ratings') is null then v_missing := array_append(v_missing, 'ratings'); end if;
  if array_length(v_missing, 1) is not null then
    raise exception 'Missing tables: %', array_to_string(v_missing, ', ');
  end if;

  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'driver_profiles' and column_name = 'date_of_birth'
  ) then
    raise exception 'driver_profiles.date_of_birth is missing';
  end if;

  select count(*) into v_zones from public.pilot_zones where active;
  if v_zones < 1 then raise exception 'No active pilot zones. Run seed.sql.'; end if;

  if not exists (select 1 from storage.buckets where id = 'driver-documents' and public = false) then
    raise exception 'Private driver-documents bucket missing';
  end if;
  if not exists (select 1 from storage.buckets where id = 'incident-evidence' and public = false) then
    raise exception 'Private incident-evidence bucket missing';
  end if;

  select count(*) into v_browser_write_policies
  from pg_policies
  where schemaname = 'public'
    and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
    and (roles @> array['authenticated']::name[] or roles @> array['anon']::name[]);
  if v_browser_write_policies > 0 then
    raise exception 'Unexpected browser write policies found: %', v_browser_write_policies;
  end if;

  select count(*) into v_service_functions
  from information_schema.routine_privileges
  where routine_schema = 'public'
    and grantee = 'service_role'
    and privilege_type = 'EXECUTE'
    and routine_name in (
      'create_trip', 'submit_manual_payment', 'activate_paid_trip',
      'set_driver_availability', 'accept_trip', 'transition_trip',
      'start_trip', 'complete_trip', 'cancel_trip_by_owner',
      'driver_release_trip', 'refuse_trip_for_safety'
    );
  if v_service_functions < 11 then
    raise exception 'Expected service-role transaction functions are not all executable. Found % of 11.', v_service_functions;
  end if;

  raise notice 'HireDriver database smoke test passed. Active zones: %', v_zones;
end $$;

select
  (select count(*) from public.pilot_zones where active) as active_zones,
  (select count(*) from pg_policies where schemaname = 'public') as public_rls_policies,
  (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects') as storage_policies,
  'HireDriver database smoke test passed' as result;
