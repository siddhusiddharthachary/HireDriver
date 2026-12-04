import { ApiError } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  PersonSummary,
  Profile,
  TripLocation,
  TripView,
  VehicleSummary,
  Zone,
} from "@/lib/types";

export interface RawTrip {
  id: string;
  owner_id: string;
  driver_id: string | null;
  vehicle_id: string;
  pickup_zone_id: string;
  drop_zone_id: string;
  pickup_address: string;
  destination_address: string;
  pickup_latitude: number | null;
  pickup_longitude: number | null;
  fare_tier: TripView["fareTier"];
  passenger_count: number;
  notes: string;
  status: TripView["status"];
  payment_status: TripView["paymentStatus"];
  base_fare_paise: number;
  night_fee_paise: number;
  total_fare_paise: number;
  driver_earning_paise: number;
  platform_fee_paise: number;
  cancellation_fee_paise: number;
  cancellation_reason: string | null;
  cancellation_actor: string | null;
  safety_reason: string | null;
  share_token: string;
  created_at: string;
  updated_at: string;
  paid_at: string | null;
  assigned_at: string | null;
  en_route_at: string | null;
  arrived_at: string | null;
  vehicle_checked_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
}

interface RawZone {
  id: string;
  name: string;
  city: string;
  active: boolean;
  sort_order: number;
}

interface RawVehicle {
  id: string;
  owner_id: string;
  registration_number: string;
  make_model: string;
  transmission: VehicleSummary["transmission"];
  fuel_type: VehicleSummary["fuelType"];
  seat_count: number;
  insurance_valid_until: string;
  puc_valid_until: string | null;
}

interface RawPerson {
  id: string;
  full_name: string;
  phone: string;
  approval_status: Profile["approvalStatus"];
}

interface RawLocation {
  trip_id: string;
  latitude: number;
  longitude: number;
  accuracy_meters: number | null;
  recorded_at: string;
}

export const TRIP_SELECT = `
  id,
  owner_id,
  driver_id,
  vehicle_id,
  pickup_zone_id,
  drop_zone_id,
  pickup_address,
  destination_address,
  pickup_latitude,
  pickup_longitude,
  fare_tier,
  passenger_count,
  notes,
  status,
  payment_status,
  base_fare_paise,
  night_fee_paise,
  total_fare_paise,
  driver_earning_paise,
  platform_fee_paise,
  cancellation_fee_paise,
  cancellation_reason,
  cancellation_actor,
  safety_reason,
  share_token,
  created_at,
  updated_at,
  paid_at,
  assigned_at,
  en_route_at,
  arrived_at,
  vehicle_checked_at,
  started_at,
  completed_at,
  cancelled_at
`;

function mapZone(raw: RawZone): Zone {
  return { id: raw.id, name: raw.name, city: raw.city, active: raw.active, sortOrder: raw.sort_order };
}

function mapVehicle(raw?: RawVehicle, maskSensitive = false): VehicleSummary | null {
  if (!raw) return null;
  const lastFour = raw.registration_number.slice(-4);
  return {
    id: raw.id,
    ownerId: maskSensitive ? "" : raw.owner_id,
    registrationNumber: maskSensitive ? `••••${lastFour}` : raw.registration_number,
    makeModel: raw.make_model,
    transmission: raw.transmission,
    fuelType: raw.fuel_type,
    seatCount: raw.seat_count,
    insuranceValidUntil: maskSensitive ? "" : raw.insurance_valid_until,
    pucValidUntil: maskSensitive ? "" : raw.puc_valid_until,
  };
}

function mapPerson(raw?: RawPerson, includePhone = true, firstNameOnly = false): PersonSummary | null {
  if (!raw) return null;
  return {
    id: raw.id,
    fullName: firstNameOnly ? raw.full_name.trim().split(/\s+/)[0] : raw.full_name,
    phone: includePhone ? raw.phone : undefined,
    approvalStatus: raw.approval_status,
  };
}

export async function enrichTrips(
  rawTrips: RawTrip[],
  visibility: "full" | "available" | "public" = "full",
): Promise<TripView[]> {
  if (!rawTrips.length) return [];
  const admin = createAdminClient();
  const zoneIds = [...new Set(rawTrips.flatMap((trip) => [trip.pickup_zone_id, trip.drop_zone_id]))];
  const vehicleIds = [...new Set(rawTrips.map((trip) => trip.vehicle_id))];
  const personIds = [
    ...new Set(rawTrips.flatMap((trip) => [trip.owner_id, trip.driver_id].filter(Boolean) as string[])),
  ];
  const tripIds = rawTrips.map((trip) => trip.id);

  const [zonesResult, vehiclesResult, peopleResult, locationsResult] = await Promise.all([
    admin.from("pilot_zones").select("id, name, city, active, sort_order").in("id", zoneIds),
    admin
      .from("vehicles")
      .select(
        "id, owner_id, registration_number, make_model, transmission, fuel_type, seat_count, insurance_valid_until, puc_valid_until",
      )
      .in("id", vehicleIds),
    personIds.length
      ? admin.from("profiles").select("id, full_name, phone, approval_status").in("id", personIds)
      : Promise.resolve({ data: [], error: null }),
    admin
      .from("trip_latest_locations")
      .select("trip_id, latitude, longitude, accuracy_meters, recorded_at")
      .in("trip_id", tripIds),
  ]);

  if (zonesResult.error) throw new ApiError(500, "Unable to load pilot zones.");
  if (vehiclesResult.error) throw new ApiError(500, "Unable to load vehicle details.");
  if (peopleResult.error) throw new ApiError(500, "Unable to load participant details.");
  if (locationsResult.error) throw new ApiError(500, "Unable to load trip location.");

  const zoneMap = new Map(((zonesResult.data ?? []) as RawZone[]).map((zone) => [zone.id, mapZone(zone)]));
  const vehicleMap = new Map(((vehiclesResult.data ?? []) as RawVehicle[]).map((vehicle) => [vehicle.id, vehicle]));
  const peopleMap = new Map(((peopleResult.data ?? []) as RawPerson[]).map((person) => [person.id, person]));
  const locationMap = new Map(
    ((locationsResult.data ?? []) as RawLocation[]).map((location) => [location.trip_id, location]),
  );

  return rawTrips.map((raw) => {
    const pickupZone = zoneMap.get(raw.pickup_zone_id);
    const dropZone = zoneMap.get(raw.drop_zone_id);
    if (!pickupZone || !dropZone) throw new ApiError(500, "A trip references an unknown zone.");
    const location = locationMap.get(raw.id);
    const latestLocation: TripLocation | null = location
      ? {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracyMeters: location.accuracy_meters,
          recordedAt: location.recorded_at,
        }
      : null;

    const common: TripView = {
      id: raw.id,
      pickupZone,
      dropZone,
      pickupAddress: raw.pickup_address,
      destinationAddress: raw.destination_address,
      pickupLatitude: raw.pickup_latitude,
      pickupLongitude: raw.pickup_longitude,
      fareTier: raw.fare_tier,
      passengerCount: raw.passenger_count,
      notes: raw.notes,
      status: raw.status,
      paymentStatus: raw.payment_status,
      baseFarePaise: raw.base_fare_paise,
      nightFeePaise: raw.night_fee_paise,
      totalFarePaise: raw.total_fare_paise,
      driverEarningPaise: raw.driver_earning_paise,
      platformFeePaise: raw.platform_fee_paise,
      cancellationFeePaise: raw.cancellation_fee_paise,
      cancellationReason: raw.cancellation_reason,
      cancellationActor: raw.cancellation_actor,
      safetyReason: raw.safety_reason,
      createdAt: raw.created_at,
      updatedAt: raw.updated_at,
      paidAt: raw.paid_at,
      assignedAt: raw.assigned_at,
      enRouteAt: raw.en_route_at,
      arrivedAt: raw.arrived_at,
      vehicleCheckedAt: raw.vehicle_checked_at,
      startedAt: raw.started_at,
      completedAt: raw.completed_at,
      cancelledAt: raw.cancelled_at,
      latestLocation,
      vehicle: mapVehicle(vehicleMap.get(raw.vehicle_id)),
    };

    if (visibility === "available") {
      return {
        ...common,
        pickupAddress: `${pickupZone.name} · exact pickup shown after acceptance`,
        destinationAddress: `${dropZone.name} · exact destination shown after acceptance`,
        pickupLatitude: null,
        pickupLongitude: null,
        notes: "",
        vehicle: mapVehicle(vehicleMap.get(raw.vehicle_id), true),
        owner: mapPerson(peopleMap.get(raw.owner_id), false, true),
      };
    }

    if (visibility === "public") {
      const terminal = ["completed", "cancelled", "vehicle_unsafe", "safety_refused"].includes(raw.status);
      return {
        ...common,
        pickupAddress: terminal ? `${pickupZone.name} area` : common.pickupAddress,
        destinationAddress: terminal ? `${dropZone.name} area` : common.destinationAddress,
        pickupLatitude: terminal ? null : common.pickupLatitude,
        pickupLongitude: terminal ? null : common.pickupLongitude,
        latestLocation: terminal ? null : common.latestLocation,
        notes: "",
        vehicle: mapVehicle(vehicleMap.get(raw.vehicle_id), true),
        driver: raw.driver_id ? mapPerson(peopleMap.get(raw.driver_id), false, true) : null,
      };
    }

    return {
      ...common,
      ownerId: raw.owner_id,
      driverId: raw.driver_id,
      vehicleId: raw.vehicle_id,
      owner: mapPerson(peopleMap.get(raw.owner_id), true),
      driver: raw.driver_id ? mapPerson(peopleMap.get(raw.driver_id), true) : null,
      shareToken: raw.share_token,
    };
  });
}

export async function getRawTrip(tripId: string): Promise<RawTrip> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("trips").select(TRIP_SELECT).eq("id", tripId).single();
  if (error || !data) throw new ApiError(404, "Trip not found.");
  return data as unknown as RawTrip;
}

export function assertTripAccess(raw: RawTrip, profile: Profile) {
  const allowed =
    profile.role === "admin" || raw.owner_id === profile.id || raw.driver_id === profile.id;
  if (!allowed) throw new ApiError(403, "You cannot view this trip.");
}

export async function getTripDetail(tripId: string, profile: Profile): Promise<TripView> {
  const raw = await getRawTrip(tripId);
  assertTripAccess(raw, profile);
  const [trip] = await enrichTrips([raw], "full");
  const admin = createAdminClient();

  if (raw.owner_id === profile.id || profile.role === "admin") {
    const { data } = await admin
      .from("trip_secrets")
      .select("start_otp, end_otp")
      .eq("trip_id", tripId)
      .maybeSingle();
    trip.startOtp = data?.start_otp ?? null;
    trip.endOtp = data?.end_otp ?? null;
  }

  return trip;
}

export async function getPublicSharedTrip(token: string): Promise<TripView> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("trips").select(TRIP_SELECT).eq("share_token", token).single();
  if (error || !data) throw new ApiError(404, "Shared trip not found.");
  const [trip] = await enrichTrips([data as unknown as RawTrip], "public");
  return trip;
}
