-- HireDriver V1 database
-- Run this entire file once in Supabase SQL Editor on a fresh project.

create extension if not exists pgcrypto;

create type public.app_role as enum ('owner', 'driver', 'admin');
create type public.approval_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.transmission_type as enum ('manual', 'automatic');
create type public.fuel_type as enum ('petrol', 'diesel', 'cng', 'hybrid', 'electric');
create type public.fare_tier as enum ('local', 'extended');
create type public.trip_status as enum (
  'awaiting_payment',
  'payment_review',
  'searching',
  'driver_assigned',
  'driver_en_route',
  'driver_arrived',
  'vehicle_check',
  'trip_in_progress',
  'completed',
  'cancelled',
  'vehicle_unsafe',
  'safety_refused',
  'disputed'
);
create type public.payment_status as enum (
  'pending',
  'submitted',
  'paid',
  'refund_pending',
  'refunded',
  'partially_refunded',
  'failed'
);
create type public.ledger_status as enum ('pending', 'paid', 'void');
create type public.incident_status as enum ('open', 'resolved', 'dismissed');

create table public.pilot_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null default 'Hyderabad',
  active boolean not null default true,
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (city, name)
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  phone text not null check (char_length(phone) between 8 and 16),
  role public.app_role not null default 'owner',
  approval_status public.approval_status not null default 'approved',
  is_available boolean not null default false,
  current_zone_id uuid references public.pilot_zones(id) on delete set null,
  reliability_strikes integer not null default 0 check (reliability_strikes >= 0),
  suspension_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.driver_profiles (
  driver_id uuid primary key references public.profiles(id) on delete cascade,
  license_number text not null default '',
  date_of_birth date,
  license_expiry date,
  experience_years integer check (experience_years between 0 and 60),
  can_drive_manual boolean not null default false,
  can_drive_automatic boolean not null default false,
  can_drive_ev boolean not null default false,
  emergency_contact_name text not null default '',
  emergency_contact_phone text not null default '',
  payout_upi text not null default '',
  profile_photo_path text,
  license_path text,
  identity_path text,
  verification_notes text,
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index profiles_phone_unique
  on public.profiles (phone);

create unique index driver_license_unique
  on public.driver_profiles (upper(license_number))
  where license_number <> '';

create unique index driver_payout_upi_unique
  on public.driver_profiles (lower(payout_upi))
  where payout_upi <> '';

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  registration_number text not null check (char_length(registration_number) between 6 and 20),
  make_model text not null check (char_length(make_model) between 2 and 100),
  transmission public.transmission_type not null,
  fuel_type public.fuel_type not null,
  seat_count integer not null check (seat_count between 2 and 7),
  insurance_valid_until date not null,
  puc_valid_until date,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, registration_number)
);

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  driver_id uuid references public.profiles(id) on delete restrict,
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  pickup_zone_id uuid not null references public.pilot_zones(id) on delete restrict,
  drop_zone_id uuid not null references public.pilot_zones(id) on delete restrict,
  pickup_address text not null check (char_length(pickup_address) between 5 and 300),
  destination_address text not null check (char_length(destination_address) between 5 and 300),
  pickup_latitude double precision check (pickup_latitude is null or pickup_latitude between -90 and 90),
  pickup_longitude double precision check (pickup_longitude is null or pickup_longitude between -180 and 180),
  fare_tier public.fare_tier not null,
  passenger_count integer not null check (passenger_count between 1 and 6),
  notes text not null default '' check (char_length(notes) <= 500),
  owner_present_confirmed boolean not null,
  documents_confirmed boolean not null,
  status public.trip_status not null default 'awaiting_payment',
  payment_status public.payment_status not null default 'pending',
  base_fare_paise integer not null check (base_fare_paise > 0),
  night_fee_paise integer not null default 0 check (night_fee_paise >= 0),
  total_fare_paise integer not null check (total_fare_paise > 0),
  driver_earning_paise integer not null check (driver_earning_paise >= 0),
  platform_fee_paise integer not null check (platform_fee_paise >= 0),
  cancellation_fee_paise integer not null default 0 check (cancellation_fee_paise >= 0),
  cancellation_reason text,
  cancellation_actor text check (cancellation_actor is null or cancellation_actor in ('owner', 'driver', 'admin')),
  safety_reason text,
  share_token uuid not null default gen_random_uuid() unique,
  paid_at timestamptz,
  assigned_at timestamptz,
  en_route_at timestamptz,
  arrived_at timestamptz,
  vehicle_checked_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fare_split check (total_fare_paise = driver_earning_paise + platform_fee_paise),
  constraint owner_must_be_present check (owner_present_confirmed = true),
  constraint documents_must_be_confirmed check (documents_confirmed = true)
);

create table public.trip_secrets (
  trip_id uuid primary key references public.trips(id) on delete cascade,
  start_otp text not null check (start_otp ~ '^[0-9]{4}$'),
  end_otp text not null check (end_otp ~ '^[0-9]{4}$'),
  start_failed_attempts integer not null default 0 check (start_failed_attempts between 0 and 100),
  end_failed_attempts integer not null default 0 check (end_failed_attempts between 0 and 100),
  start_locked_until timestamptz,
  end_locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null unique references public.trips(id) on delete cascade,
  provider text not null check (provider in ('demo', 'manual_upi')),
  manual_utr text unique,
  amount_paise integer not null check (amount_paise > 0),
  refund_amount_paise integer not null default 0 check (refund_amount_paise >= 0),
  status public.payment_status not null default 'pending',
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  raw_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.driver_ledger (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.profiles(id) on delete restrict,
  trip_id uuid not null references public.trips(id) on delete restrict,
  entry_type text not null check (entry_type in ('trip', 'cancellation', 'arrival_compensation', 'adjustment')),
  amount_paise integer not null check (amount_paise >= 0),
  status public.ledger_status not null default 'pending',
  note text not null default '',
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  unique (trip_id, entry_type)
);

create table public.trip_locations (
  id bigint generated always as identity primary key,
  trip_id uuid not null references public.trips(id) on delete cascade,
  driver_id uuid not null references public.profiles(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy_meters double precision check (accuracy_meters is null or accuracy_meters between 0 and 10000),
  recorded_at timestamptz not null default now()
);

create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete restrict,
  reporter_id uuid not null references public.profiles(id) on delete restrict,
  category text not null check (category in (
    'accident', 'unsafe_vehicle', 'aggressive_behavior', 'harassment',
    'traffic_fine', 'vehicle_damage', 'payment', 'other'
  )),
  description text not null check (char_length(description) between 20 and 3000),
  emergency_services_contacted boolean not null default false,
  police_reference text not null default '',
  insurer_reference text not null default '',
  evidence_paths text[] not null default '{}',
  status public.incident_status not null default 'open',
  resolution_note text,
  resolved_by uuid references public.profiles(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (author_id <> target_id),
  unique (trip_id, author_id)
);

create table public.admin_audit_log (
  id bigint generated always as identity primary key,
  admin_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index trips_owner_created_idx on public.trips(owner_id, created_at desc);
create index trips_driver_created_idx on public.trips(driver_id, created_at desc);
create index trips_searching_idx on public.trips(pickup_zone_id, created_at)
  where status = 'searching' and driver_id is null and payment_status = 'paid';
create index payments_status_idx on public.payments(status, created_at desc);
create index incidents_status_idx on public.incidents(status, created_at desc);
create index trip_locations_latest_idx on public.trip_locations(trip_id, recorded_at desc);
create index driver_ledger_status_idx on public.driver_ledger(driver_id, status, created_at desc);

create unique index one_active_trip_per_driver
  on public.trips(driver_id)
  where driver_id is not null
    and status in (
      'driver_assigned', 'driver_en_route', 'driver_arrived',
      'vehicle_check', 'trip_in_progress', 'disputed'
    );

create unique index one_active_trip_per_owner
  on public.trips(owner_id)
  where status in (
    'awaiting_payment', 'payment_review', 'searching', 'driver_assigned',
    'driver_en_route', 'driver_arrived', 'vehicle_check', 'trip_in_progress', 'disputed'
  );

create or replace view public.trip_latest_locations as
select distinct on (trip_id)
  trip_id, latitude, longitude, accuracy_meters, recorded_at
from public.trip_locations
order by trip_id, recorded_at desc;

revoke all on public.trip_latest_locations from anon, authenticated;
grant select on public.trip_latest_locations to service_role;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger pilot_zones_touch_updated_at before update on public.pilot_zones
for each row execute function public.touch_updated_at();
create trigger profiles_touch_updated_at before update on public.profiles
for each row execute function public.touch_updated_at();
create trigger driver_profiles_touch_updated_at before update on public.driver_profiles
for each row execute function public.touch_updated_at();
create trigger vehicles_touch_updated_at before update on public.vehicles
for each row execute function public.touch_updated_at();
create trigger trips_touch_updated_at before update on public.trips
for each row execute function public.touch_updated_at();
create trigger payments_touch_updated_at before update on public.payments
for each row execute function public.touch_updated_at();
create trigger incidents_touch_updated_at before update on public.incidents
for each row execute function public.touch_updated_at();
create trigger ratings_touch_updated_at before update on public.ratings
for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role public.app_role;
  initial_approval public.approval_status;
begin
  requested_role := case
    when new.raw_user_meta_data ->> 'role' = 'driver' then 'driver'::public.app_role
    else 'owner'::public.app_role
  end;
  initial_approval := case
    when requested_role = 'driver' then 'pending'::public.approval_status
    else 'approved'::public.approval_status
  end;

  insert into public.profiles (
    id, full_name, phone, role, approval_status
  ) values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'HireDriver User'),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'phone'), ''), '0000000000'),
    requested_role,
    initial_approval
  );

  if requested_role = 'driver' then
    insert into public.driver_profiles(driver_id) values (new.id);
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.create_trip(
  p_owner_id uuid,
  p_pickup_zone_id uuid,
  p_drop_zone_id uuid,
  p_pickup_address text,
  p_destination_address text,
  p_pickup_latitude double precision,
  p_pickup_longitude double precision,
  p_fare_tier public.fare_tier,
  p_passenger_count integer,
  p_notes text,
  p_registration_number text,
  p_make_model text,
  p_transmission public.transmission_type,
  p_fuel_type public.fuel_type,
  p_seat_count integer,
  p_insurance_valid_until date,
  p_puc_valid_until date,
  p_owner_present_confirmed boolean,
  p_documents_confirmed boolean,
  p_start_otp text,
  p_end_otp text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vehicle_id uuid;
  v_trip public.trips;
  v_base integer;
  v_night integer;
  v_driver integer;
  v_platform integer;
  v_hour integer;
begin
  if not exists (
    select 1 from public.profiles
    where id = p_owner_id and role = 'owner' and approval_status = 'approved'
  ) then
    raise exception 'Only an approved owner can request a driver';
  end if;

  if exists (
    select 1 from public.trips
    where owner_id = p_owner_id
      and status in (
        'awaiting_payment', 'payment_review', 'searching', 'driver_assigned',
        'driver_en_route', 'driver_arrived', 'vehicle_check', 'trip_in_progress', 'disputed'
      )
  ) then
    raise exception 'Complete or cancel your active request before creating another';
  end if;

  if not exists (select 1 from public.pilot_zones where id = p_pickup_zone_id and active) or
     not exists (select 1 from public.pilot_zones where id = p_drop_zone_id and active) then
    raise exception 'Pickup and destination must be inside the active pilot zones';
  end if;

  if p_owner_present_confirmed is not true or p_documents_confirmed is not true then
    raise exception 'Required owner and vehicle declarations were not confirmed';
  end if;

  if p_passenger_count > p_seat_count - 1 then
    raise exception 'Passenger count must leave one seat for the hired driver';
  end if;

  if p_insurance_valid_until < (timezone('Asia/Kolkata', now()))::date then
    raise exception 'Vehicle insurance must be valid on the booking date';
  end if;
  if p_fuel_type <> 'electric' and (p_puc_valid_until is null or p_puc_valid_until < (timezone('Asia/Kolkata', now()))::date) then
    raise exception 'A valid PUC is required for non-electric vehicles';
  end if;

  insert into public.vehicles (
    owner_id, registration_number, make_model, transmission, fuel_type,
    seat_count, insurance_valid_until, puc_valid_until, active
  ) values (
    p_owner_id, upper(trim(p_registration_number)), trim(p_make_model), p_transmission,
    p_fuel_type, p_seat_count, p_insurance_valid_until, p_puc_valid_until, true
  )
  on conflict (owner_id, registration_number) do update set
    make_model = excluded.make_model,
    transmission = excluded.transmission,
    fuel_type = excluded.fuel_type,
    seat_count = excluded.seat_count,
    insurance_valid_until = excluded.insurance_valid_until,
    puc_valid_until = excluded.puc_valid_until,
    active = true
  returning id into v_vehicle_id;

  v_base := case when p_fare_tier = 'local' then 29900 else 44900 end;
  v_hour := extract(hour from timezone('Asia/Kolkata', now()));
  v_night := case when v_hour >= 22 or v_hour < 6 then 10000 else 0 end;
  v_driver := floor(v_base * 0.80)::integer + v_night;
  v_platform := v_base - floor(v_base * 0.80)::integer;

  insert into public.trips (
    owner_id, vehicle_id, pickup_zone_id, drop_zone_id,
    pickup_address, destination_address, pickup_latitude, pickup_longitude,
    fare_tier, passenger_count, notes, owner_present_confirmed, documents_confirmed,
    base_fare_paise, night_fee_paise, total_fare_paise,
    driver_earning_paise, platform_fee_paise
  ) values (
    p_owner_id, v_vehicle_id, p_pickup_zone_id, p_drop_zone_id,
    trim(p_pickup_address), trim(p_destination_address), p_pickup_latitude, p_pickup_longitude,
    p_fare_tier, p_passenger_count, coalesce(trim(p_notes), ''), true, true,
    v_base, v_night, v_base + v_night, v_driver, v_platform
  ) returning * into v_trip;

  insert into public.trip_secrets(trip_id, start_otp, end_otp)
  values (v_trip.id, p_start_otp, p_end_otp);

  return to_jsonb(v_trip);
end;
$$;

create or replace function public.submit_manual_payment(
  p_trip_id uuid,
  p_owner_id uuid,
  p_utr text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip public.trips;
begin
  select * into v_trip from public.trips where id = p_trip_id for update;
  if not found or v_trip.owner_id <> p_owner_id then raise exception 'Trip not found'; end if;
  if v_trip.status not in ('awaiting_payment', 'payment_review') then
    raise exception 'This trip is not awaiting payment';
  end if;

  insert into public.payments(trip_id, provider, manual_utr, amount_paise, status)
  values (p_trip_id, 'manual_upi', upper(trim(p_utr)), v_trip.total_fare_paise, 'submitted')
  on conflict (trip_id) do update set
    provider = 'manual_upi',
    manual_utr = excluded.manual_utr,
    amount_paise = excluded.amount_paise,
    status = 'submitted',
    verified_by = null,
    verified_at = null;

  update public.trips
  set status = 'payment_review', payment_status = 'submitted'
  where id = p_trip_id
  returning * into v_trip;

  return to_jsonb(v_trip);
end;
$$;

create or replace function public.activate_paid_trip(
  p_trip_id uuid,
  p_provider text,
  p_manual_utr text default null,
  p_verified_by uuid default null,
  p_raw_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip public.trips;
begin
  select * into v_trip from public.trips where id = p_trip_id for update;
  if not found then raise exception 'Trip not found'; end if;
  if v_trip.status = 'cancelled' then raise exception 'A cancelled trip cannot be activated'; end if;
  if p_provider not in ('demo', 'manual_upi') then raise exception 'Unsupported payment provider'; end if;

  insert into public.payments(
    trip_id, provider, manual_utr, amount_paise, status, verified_by, verified_at, raw_metadata
  ) values (
    p_trip_id, p_provider, p_manual_utr, v_trip.total_fare_paise,
    'paid', p_verified_by, now(), coalesce(p_raw_metadata, '{}'::jsonb)
  )
  on conflict (trip_id) do update set
    provider = excluded.provider,
    manual_utr = coalesce(excluded.manual_utr, public.payments.manual_utr),
    amount_paise = excluded.amount_paise,
    status = 'paid',
    verified_by = excluded.verified_by,
    verified_at = now(),
    raw_metadata = public.payments.raw_metadata || excluded.raw_metadata;

  update public.trips
  set status = case when status in ('awaiting_payment', 'payment_review') then 'searching'::public.trip_status else status end,
      payment_status = 'paid',
      paid_at = coalesce(paid_at, now())
  where id = p_trip_id
  returning * into v_trip;

  return to_jsonb(v_trip);
end;
$$;

create or replace function public.set_driver_availability(
  p_driver_id uuid,
  p_available boolean,
  p_zone_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_driver public.driver_profiles;
  v_profile public.profiles;
begin
  select * into v_profile from public.profiles where id = p_driver_id for update;
  if not found or v_profile.role <> 'driver' or v_profile.approval_status <> 'approved' then
    raise exception 'Only an approved driver can change availability';
  end if;

  select * into v_driver from public.driver_profiles where driver_id = p_driver_id;
  if not found or v_driver.license_number = '' or v_driver.date_of_birth is null
     or v_driver.date_of_birth > ((timezone('Asia/Kolkata', now()))::date - interval '21 years')::date
     or v_driver.license_expiry is null
     or v_driver.license_expiry < (timezone('Asia/Kolkata', now()))::date
     or v_driver.profile_photo_path is null or v_driver.license_path is null or v_driver.identity_path is null
     or not (v_driver.can_drive_manual or v_driver.can_drive_automatic) then
    raise exception 'Complete driver verification and keep the licence valid before going online';
  end if;

  if p_available and (p_zone_id is null or not exists (
    select 1 from public.pilot_zones where id = p_zone_id and active
  )) then
    raise exception 'Select an active pickup zone before going online';
  end if;

  if p_available and exists (
    select 1 from public.trips
    where driver_id = p_driver_id
      and status in ('driver_assigned', 'driver_en_route', 'driver_arrived', 'vehicle_check', 'trip_in_progress', 'disputed')
  ) then
    raise exception 'Complete the active trip before going online';
  end if;

  update public.profiles
  set is_available = p_available,
      current_zone_id = case when p_available then p_zone_id else current_zone_id end
  where id = p_driver_id
  returning * into v_profile;

  return to_jsonb(v_profile);
end;
$$;

create or replace function public.accept_trip(
  p_trip_id uuid,
  p_driver_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip public.trips;
  v_profile public.profiles;
  v_driver public.driver_profiles;
  v_vehicle public.vehicles;
begin
  select * into v_profile from public.profiles where id = p_driver_id for update;
  if not found or v_profile.role <> 'driver' or v_profile.approval_status <> 'approved'
     or v_profile.is_available is not true then
    raise exception 'Driver is not approved or is offline';
  end if;

  if exists (
    select 1 from public.trips
    where driver_id = p_driver_id
      and status in ('driver_assigned', 'driver_en_route', 'driver_arrived', 'vehicle_check', 'trip_in_progress', 'disputed')
  ) then
    raise exception 'You already have an active trip';
  end if;

  select * into v_trip from public.trips where id = p_trip_id for update;
  if not found or v_trip.status <> 'searching' or v_trip.driver_id is not null
     or v_trip.payment_status <> 'paid' then
    raise exception 'This trip is no longer available';
  end if;
  if v_profile.current_zone_id is distinct from v_trip.pickup_zone_id then
    raise exception 'This request is outside your selected pickup zone';
  end if;

  select * into v_driver from public.driver_profiles where driver_id = p_driver_id;
  select * into v_vehicle from public.vehicles where id = v_trip.vehicle_id;
  if v_driver.date_of_birth is null or v_driver.date_of_birth > ((timezone('Asia/Kolkata', now()))::date - interval '21 years')::date then
    raise exception 'Drivers must be at least 21 years old for this pilot';
  end if;
  if v_driver.license_expiry is null or v_driver.license_expiry < (timezone('Asia/Kolkata', now()))::date then
    raise exception 'Your driving licence is expired';
  end if;
  if v_vehicle.transmission = 'manual' and v_driver.can_drive_manual is not true then
    raise exception 'This vehicle requires a manual-transmission driver';
  end if;
  if v_vehicle.transmission = 'automatic' and v_driver.can_drive_automatic is not true then
    raise exception 'This vehicle requires an automatic-transmission driver';
  end if;
  if v_vehicle.fuel_type = 'electric' and v_driver.can_drive_ev is not true then
    raise exception 'This trip requires a driver approved for electric vehicles';
  end if;

  update public.trips
  set driver_id = p_driver_id, status = 'driver_assigned', assigned_at = now()
  where id = p_trip_id
  returning * into v_trip;

  update public.profiles set is_available = false where id = p_driver_id;
  return to_jsonb(v_trip);
end;
$$;

create or replace function public.transition_trip(
  p_trip_id uuid,
  p_driver_id uuid,
  p_new_status public.trip_status
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip public.trips;
begin
  select * into v_trip from public.trips where id = p_trip_id for update;
  if not found or v_trip.driver_id <> p_driver_id then raise exception 'Trip not found'; end if;

  if not (
    (v_trip.status = 'driver_assigned' and p_new_status = 'driver_en_route') or
    (v_trip.status = 'driver_en_route' and p_new_status = 'driver_arrived') or
    (v_trip.status = 'driver_arrived' and p_new_status = 'vehicle_check')
  ) then
    raise exception 'Invalid trip status transition';
  end if;

  update public.trips
  set status = p_new_status,
      en_route_at = case when p_new_status = 'driver_en_route' then now() else en_route_at end,
      arrived_at = case when p_new_status = 'driver_arrived' then now() else arrived_at end,
      vehicle_checked_at = case when p_new_status = 'vehicle_check' then now() else vehicle_checked_at end
  where id = p_trip_id
  returning * into v_trip;
  return to_jsonb(v_trip);
end;
$$;

create or replace function public.start_trip(
  p_trip_id uuid,
  p_driver_id uuid,
  p_otp text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip public.trips;
  v_secret public.trip_secrets;
  v_attempts integer;
begin
  select * into v_trip from public.trips where id = p_trip_id for update;
  if not found or v_trip.driver_id <> p_driver_id then raise exception 'Trip not found'; end if;
  if v_trip.status <> 'vehicle_check' then raise exception 'Complete the vehicle check first'; end if;

  select * into v_secret from public.trip_secrets where trip_id = p_trip_id for update;
  if v_secret.start_locked_until is not null and v_secret.start_locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'Too many incorrect attempts. Start confirmation is temporarily locked.');
  end if;

  if v_secret.start_otp <> trim(p_otp) then
    v_attempts := case
      when v_secret.start_locked_until is not null and v_secret.start_locked_until <= now() then 1
      else v_secret.start_failed_attempts + 1
    end;
    update public.trip_secrets
    set start_failed_attempts = v_attempts,
        start_locked_until = case when v_attempts >= 5 then now() + interval '10 minutes' else null end
    where trip_id = p_trip_id;
    return jsonb_build_object(
      'ok', false,
      'error', case when v_attempts >= 5
        then 'Too many incorrect attempts. Start confirmation is locked for 10 minutes.'
        else format('Incorrect start OTP. %s attempt(s) remain.', 5 - v_attempts)
      end
    );
  end if;

  update public.trip_secrets set start_failed_attempts = 0, start_locked_until = null where trip_id = p_trip_id;
  update public.trips set status = 'trip_in_progress', started_at = now()
  where id = p_trip_id returning * into v_trip;
  return jsonb_build_object('ok', true, 'trip', to_jsonb(v_trip));
end;
$$;

create or replace function public.complete_trip(
  p_trip_id uuid,
  p_driver_id uuid,
  p_otp text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip public.trips;
  v_secret public.trip_secrets;
  v_attempts integer;
begin
  select * into v_trip from public.trips where id = p_trip_id for update;
  if not found or v_trip.driver_id <> p_driver_id then raise exception 'Trip not found'; end if;
  if v_trip.status <> 'trip_in_progress' then raise exception 'This trip is not in progress'; end if;

  select * into v_secret from public.trip_secrets where trip_id = p_trip_id for update;
  if v_secret.end_locked_until is not null and v_secret.end_locked_until > now() then
    return jsonb_build_object('ok', false, 'error', 'Too many incorrect attempts. Completion is temporarily locked.');
  end if;

  if v_secret.end_otp <> trim(p_otp) then
    v_attempts := case
      when v_secret.end_locked_until is not null and v_secret.end_locked_until <= now() then 1
      else v_secret.end_failed_attempts + 1
    end;
    update public.trip_secrets
    set end_failed_attempts = v_attempts,
        end_locked_until = case when v_attempts >= 5 then now() + interval '10 minutes' else null end
    where trip_id = p_trip_id;
    return jsonb_build_object(
      'ok', false,
      'error', case when v_attempts >= 5
        then 'Too many incorrect attempts. Completion is locked for 10 minutes.'
        else format('Incorrect end OTP. %s attempt(s) remain.', 5 - v_attempts)
      end
    );
  end if;

  update public.trip_secrets set end_failed_attempts = 0, end_locked_until = null where trip_id = p_trip_id;
  update public.trips set status = 'completed', completed_at = now()
  where id = p_trip_id returning * into v_trip;

  insert into public.driver_ledger(driver_id, trip_id, entry_type, amount_paise, note)
  values (p_driver_id, p_trip_id, 'trip', v_trip.driver_earning_paise, 'Completed HireDriver trip')
  on conflict (trip_id, entry_type) do nothing;

  update public.profiles
  set is_available = false
  where id = p_driver_id;

  return jsonb_build_object('ok', true, 'trip', to_jsonb(v_trip));
end;
$$;

create or replace function public.cancel_trip_by_owner(
  p_trip_id uuid,
  p_owner_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip public.trips;
  v_refund integer := 0;
  v_fee integer := 0;
  v_driver_comp integer := 0;
begin
  select * into v_trip from public.trips where id = p_trip_id for update;
  if not found or v_trip.owner_id <> p_owner_id then raise exception 'Trip not found'; end if;

  if v_trip.status in ('trip_in_progress', 'completed', 'cancelled', 'vehicle_unsafe', 'safety_refused', 'disputed') then
    raise exception 'This trip can no longer be cancelled in the app';
  end if;

  if v_trip.payment_status = 'paid' then
    if v_trip.status = 'searching' then
      v_refund := v_trip.total_fare_paise;
    elsif v_trip.status = 'driver_assigned' and v_trip.assigned_at >= now() - interval '2 minutes' then
      v_refund := v_trip.total_fare_paise;
    elsif v_trip.status in ('driver_assigned', 'driver_en_route', 'driver_arrived', 'vehicle_check') then
      v_fee := least(9900, v_trip.total_fare_paise);
      v_refund := v_trip.total_fare_paise - v_fee;
      v_driver_comp := floor(v_fee * 0.80)::integer;
    end if;
  elsif v_trip.payment_status = 'submitted' then
    v_refund := 0;
  end if;

  update public.trips
  set status = 'cancelled',
      cancellation_reason = trim(p_reason),
      cancellation_actor = 'owner',
      cancellation_fee_paise = v_fee,
      cancelled_at = now(),
      payment_status = case when v_refund > 0 then 'refund_pending'::public.payment_status else payment_status end
  where id = p_trip_id
  returning * into v_trip;

  if v_trip.driver_id is not null then
    update public.profiles
    set is_available = false
    where id = v_trip.driver_id;
  end if;

  if v_driver_comp > 0 and v_trip.driver_id is not null then
    insert into public.driver_ledger(driver_id, trip_id, entry_type, amount_paise, note)
    values (v_trip.driver_id, p_trip_id, 'cancellation', v_driver_comp, 'Owner cancelled after the free window')
    on conflict (trip_id, entry_type) do nothing;
  end if;

  if v_refund > 0 then
    update public.payments
    set refund_amount_paise = v_refund, status = 'refund_pending'
    where trip_id = p_trip_id;
  end if;

  return jsonb_build_object(
    'trip_id', p_trip_id,
    'refund_amount_paise', v_refund,
    'cancellation_fee_paise', v_fee,
    'driver_compensation_paise', v_driver_comp
  );
end;
$$;

create or replace function public.driver_release_trip(
  p_trip_id uuid,
  p_driver_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip public.trips;
begin
  select * into v_trip from public.trips where id = p_trip_id for update;
  if not found or v_trip.driver_id <> p_driver_id then raise exception 'Trip not found'; end if;
  if v_trip.status not in ('driver_assigned', 'driver_en_route', 'driver_arrived', 'vehicle_check') then
    raise exception 'This trip can no longer be released';
  end if;

  update public.trips
  set driver_id = null,
      status = 'searching',
      assigned_at = null,
      en_route_at = null,
      arrived_at = null,
      vehicle_checked_at = null,
      cancellation_reason = trim(p_reason),
      cancellation_actor = 'driver'
  where id = p_trip_id
  returning * into v_trip;

  update public.profiles
  set reliability_strikes = reliability_strikes + 1,
      is_available = false
  where id = p_driver_id;

  return to_jsonb(v_trip);
end;
$$;

create or replace function public.refuse_trip_for_safety(
  p_trip_id uuid,
  p_driver_id uuid,
  p_type public.trip_status,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_trip public.trips;
  v_refund integer := 0;
  v_comp integer := 0;
begin
  if p_type not in ('vehicle_unsafe', 'safety_refused') then raise exception 'Invalid refusal type'; end if;
  select * into v_trip from public.trips where id = p_trip_id for update;
  if not found or v_trip.driver_id <> p_driver_id then raise exception 'Trip not found'; end if;
  if v_trip.status not in ('driver_assigned', 'driver_en_route', 'driver_arrived', 'vehicle_check', 'trip_in_progress') then
    raise exception 'This trip cannot be refused at its current stage';
  end if;

  if p_type = 'vehicle_unsafe' and v_trip.status not in ('driver_arrived', 'vehicle_check') then
    raise exception 'Vehicle safety refusal is available only after arrival';
  end if;

  if p_type = 'vehicle_unsafe' and v_trip.payment_status = 'paid' then
    v_comp := least(9900, v_trip.total_fare_paise);
    v_refund := v_trip.total_fare_paise - v_comp;
  end if;

  update public.trips
  set status = p_type,
      safety_reason = trim(p_reason),
      cancelled_at = now(),
      cancellation_fee_paise = case when p_type = 'vehicle_unsafe' then v_comp else 0 end,
      payment_status = case when v_refund > 0 then 'refund_pending'::public.payment_status else payment_status end
  where id = p_trip_id
  returning * into v_trip;

  update public.profiles
  set is_available = false
  where id = p_driver_id;

  if v_comp > 0 then
    insert into public.driver_ledger(driver_id, trip_id, entry_type, amount_paise, note)
    values (p_driver_id, p_trip_id, 'arrival_compensation', v_comp, 'Vehicle declined after safety inspection')
    on conflict (trip_id, entry_type) do nothing;
  end if;

  if v_refund > 0 then
    update public.payments set refund_amount_paise = v_refund, status = 'refund_pending'
    where trip_id = p_trip_id;
  end if;

  return jsonb_build_object('trip', to_jsonb(v_trip), 'refund_amount_paise', v_refund, 'driver_compensation_paise', v_comp);
end;
$$;

-- Restrict privileged transaction functions to the server-side service role.
revoke all on function public.create_trip(uuid, uuid, uuid, text, text, double precision, double precision, public.fare_tier, integer, text, text, text, public.transmission_type, public.fuel_type, integer, date, date, boolean, boolean, text, text) from public, anon, authenticated;
revoke all on function public.submit_manual_payment(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.activate_paid_trip(uuid, text, text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.set_driver_availability(uuid, boolean, uuid) from public, anon, authenticated;
revoke all on function public.accept_trip(uuid, uuid) from public, anon, authenticated;
revoke all on function public.transition_trip(uuid, uuid, public.trip_status) from public, anon, authenticated;
revoke all on function public.start_trip(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.complete_trip(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.cancel_trip_by_owner(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.driver_release_trip(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.refuse_trip_for_safety(uuid, uuid, public.trip_status, text) from public, anon, authenticated;

grant execute on function public.create_trip(uuid, uuid, uuid, text, text, double precision, double precision, public.fare_tier, integer, text, text, text, public.transmission_type, public.fuel_type, integer, date, date, boolean, boolean, text, text) to service_role;
grant execute on function public.submit_manual_payment(uuid, uuid, text) to service_role;
grant execute on function public.activate_paid_trip(uuid, text, text, uuid, jsonb) to service_role;
grant execute on function public.set_driver_availability(uuid, boolean, uuid) to service_role;
grant execute on function public.accept_trip(uuid, uuid) to service_role;
grant execute on function public.transition_trip(uuid, uuid, public.trip_status) to service_role;
grant execute on function public.start_trip(uuid, uuid, text) to service_role;
grant execute on function public.complete_trip(uuid, uuid, text) to service_role;
grant execute on function public.cancel_trip_by_owner(uuid, uuid, text) to service_role;
grant execute on function public.driver_release_trip(uuid, uuid, text) to service_role;
grant execute on function public.refuse_trip_for_safety(uuid, uuid, public.trip_status, text) to service_role;

alter table public.pilot_zones enable row level security;
alter table public.profiles enable row level security;
alter table public.driver_profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.trips enable row level security;
alter table public.trip_secrets enable row level security;
alter table public.payments enable row level security;
alter table public.driver_ledger enable row level security;
alter table public.trip_locations enable row level security;
alter table public.incidents enable row level security;
alter table public.ratings enable row level security;
alter table public.admin_audit_log enable row level security;

-- Browser clients are read-only for application tables. All writes pass through
-- authenticated Next.js server routes using the server-only service key.
revoke insert, update, delete on all tables in schema public from anon, authenticated;

create policy zones_read_active on public.pilot_zones
for select to authenticated using (active = true);

create policy profiles_read_own on public.profiles
for select to authenticated using (id = auth.uid());
create policy driver_profiles_read_own on public.driver_profiles
for select to authenticated using (driver_id = auth.uid());
create policy vehicles_read_own on public.vehicles
for select to authenticated using (owner_id = auth.uid());

create policy trips_read_participant on public.trips
for select to authenticated using (owner_id = auth.uid() or driver_id = auth.uid());

create policy payments_read_owner on public.payments
for select to authenticated using (
  exists (select 1 from public.trips where trips.id = payments.trip_id and trips.owner_id = auth.uid())
);

create policy ledger_read_driver on public.driver_ledger
for select to authenticated using (driver_id = auth.uid());

create policy locations_read_participant on public.trip_locations
for select to authenticated using (
  exists (
    select 1 from public.trips
    where trips.id = trip_locations.trip_id
      and (trips.owner_id = auth.uid() or trips.driver_id = auth.uid())
  )
);

create policy incidents_read_participant on public.incidents
for select to authenticated using (
  reporter_id = auth.uid() or exists (
    select 1 from public.trips
    where trips.id = incidents.trip_id
      and (trips.owner_id = auth.uid() or trips.driver_id = auth.uid())
  )
);

create policy ratings_read_participant on public.ratings
for select to authenticated using (author_id = auth.uid() or target_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'driver-documents',
  'driver-documents',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'incident-evidence',
  'incident-evidence',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy driver_documents_insert_own on storage.objects
for insert to authenticated with check (
  bucket_id = 'driver-documents' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy driver_documents_select_own on storage.objects
for select to authenticated using (
  bucket_id = 'driver-documents' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy driver_documents_update_own on storage.objects
for update to authenticated using (
  bucket_id = 'driver-documents' and (storage.foldername(name))[1] = auth.uid()::text
) with check (
  bucket_id = 'driver-documents' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy driver_documents_delete_own on storage.objects
for delete to authenticated using (
  bucket_id = 'driver-documents' and (storage.foldername(name))[1] = auth.uid()::text
);

create policy incident_evidence_insert_own on storage.objects
for insert to authenticated with check (
  bucket_id = 'incident-evidence' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy incident_evidence_select_own on storage.objects
for select to authenticated using (
  bucket_id = 'incident-evidence' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy incident_evidence_delete_own on storage.objects
for delete to authenticated using (
  bucket_id = 'incident-evidence' and (storage.foldername(name))[1] = auth.uid()::text
);
