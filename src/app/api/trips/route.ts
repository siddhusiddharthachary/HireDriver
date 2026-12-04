import { randomInt } from "node:crypto";
import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { enrichTrips, TRIP_SELECT, type RawTrip } from "@/lib/trips";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DriverTripsResponse, OwnerTripsResponse } from "@/lib/types";
import { createTripSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
const CLOSED = new Set(["completed", "cancelled", "vehicle_unsafe", "safety_refused"]);

export async function GET() {
  try {
    const { profile } = await requireApiContext();
    const admin = createAdminClient();

    if (profile.role === "owner") {
      const { data, error } = await admin
        .from("trips")
        .select(TRIP_SELECT)
        .eq("owner_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      const trips = await enrichTrips((data ?? []) as unknown as RawTrip[]);
      const response: OwnerTripsResponse = {
        active: trips.filter((trip) => !CLOSED.has(trip.status)),
        history: trips.filter((trip) => CLOSED.has(trip.status)),
      };
      return ok(response);
    }

    if (profile.role === "driver") {
      const availablePromise =
        profile.approvalStatus === "approved" && profile.isAvailable && profile.currentZoneId
          ? admin
              .from("trips")
              .select(TRIP_SELECT)
              .eq("status", "searching")
              .eq("payment_status", "paid")
              .eq("pickup_zone_id", profile.currentZoneId)
              .is("driver_id", null)
              .order("created_at", { ascending: true })
              .limit(30)
          : Promise.resolve({ data: [], error: null });
      const minePromise = admin
        .from("trips")
        .select(TRIP_SELECT)
        .eq("driver_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(100);
      const ledgerPromise = admin
        .from("driver_ledger")
        .select("amount_paise, status")
        .eq("driver_id", profile.id);
      const driverProfilePromise = admin
        .from("driver_profiles")
        .select("can_drive_manual, can_drive_automatic, can_drive_ev")
        .eq("driver_id", profile.id)
        .single();

      const [availableResult, mineResult, ledgerResult, driverResult] = await Promise.all([
        availablePromise,
        minePromise,
        ledgerPromise,
        driverProfilePromise,
      ]);
      if (availableResult.error) throw availableResult.error;
      if (mineResult.error) throw mineResult.error;
      if (ledgerResult.error) throw ledgerResult.error;
      if (driverResult.error) throw driverResult.error;

      const allAvailable = await enrichTrips(
        (availableResult.data ?? []) as unknown as RawTrip[],
        "available",
      );
      const abilities = driverResult.data;
      const available = allAvailable.filter((trip) => {
        if (!trip.vehicle) return false;
        const transmissionOk =
          trip.vehicle.transmission === "manual"
            ? abilities.can_drive_manual
            : abilities.can_drive_automatic;
        const evOk = trip.vehicle.fuelType !== "electric" || abilities.can_drive_ev;
        return transmissionOk && evOk;
      });
      const mine = await enrichTrips((mineResult.data ?? []) as unknown as RawTrip[]);
      const ledger = ledgerResult.data ?? [];
      const response: DriverTripsResponse = {
        available,
        active: mine.filter((trip) => !CLOSED.has(trip.status)),
        history: mine.filter((trip) => CLOSED.has(trip.status)),
        earnings: {
          pendingPaise: ledger.filter((entry) => entry.status === "pending").reduce((sum, entry) => sum + entry.amount_paise, 0),
          paidPaise: ledger.filter((entry) => entry.status === "paid").reduce((sum, entry) => sum + entry.amount_paise, 0),
        },
      };
      return ok(response);
    }

    const { data, error } = await admin
      .from("trips")
      .select(TRIP_SELECT)
      .order("created_at", { ascending: false })
      .limit(150);
    if (error) throw error;
    return ok({ trips: await enrichTrips((data ?? []) as unknown as RawTrip[]) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { profile } = await requireApiContext(["owner"]);
    if (profile.approvalStatus !== "approved") throw new ApiError(403, "Your owner account is not active.");
    const input = createTripSchema.parse(await request.json());
    const admin = createAdminClient();
    const startOtp = randomInt(1000, 10_000).toString();
    let endOtp = randomInt(1000, 10_000).toString();
    if (endOtp === startOtp) endOtp = ((Number(endOtp) + 173) % 9000 + 1000).toString().slice(-4);

    const { data, error } = await admin.rpc("create_trip", {
      p_owner_id: profile.id,
      p_pickup_zone_id: input.pickupZoneId,
      p_drop_zone_id: input.dropZoneId,
      p_pickup_address: input.pickupAddress,
      p_destination_address: input.destinationAddress,
      p_pickup_latitude: input.pickupLatitude ?? null,
      p_pickup_longitude: input.pickupLongitude ?? null,
      p_fare_tier: input.fareTier,
      p_passenger_count: input.passengerCount,
      p_notes: input.notes,
      p_registration_number: input.registrationNumber,
      p_make_model: input.makeModel,
      p_transmission: input.transmission,
      p_fuel_type: input.fuelType,
      p_seat_count: input.seatCount,
      p_insurance_valid_until: input.insuranceValidUntil,
      p_puc_valid_until: input.pucValidUntil,
      p_owner_present_confirmed: input.ownerPresentConfirmed,
      p_documents_confirmed: input.documentsConfirmed,
      p_start_otp: startOtp,
      p_end_otp: endOtp,
    });
    if (error) throw new ApiError(400, error.message);
    return ok({ tripId: (data as { id: string }).id }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
