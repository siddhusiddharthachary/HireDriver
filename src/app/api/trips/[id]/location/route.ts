import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { getRawTrip } from "@/lib/trips";
import { createAdminClient } from "@/lib/supabase/admin";
import { locationSchema } from "@/lib/validation";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext(["driver"]);
    const input = locationSchema.parse(await request.json());
    const { id } = await context.params;
    const trip = await getRawTrip(id);
    if (trip.driver_id !== profile.id) throw new ApiError(403, "You are not assigned to this trip.");
    if (!["driver_en_route", "driver_arrived", "vehicle_check", "trip_in_progress"].includes(trip.status)) {
      throw new ApiError(400, "Location sharing is not active for this trip.");
    }

    const admin = createAdminClient();
    const { data: latest } = await admin
      .from("trip_locations")
      .select("recorded_at")
      .eq("trip_id", id)
      .order("recorded_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (latest && Date.now() - new Date(latest.recorded_at).getTime() < 8_000) {
      return ok({ recorded: false, throttled: true });
    }

    const { error } = await admin.from("trip_locations").insert({
      trip_id: id,
      driver_id: profile.id,
      latitude: input.latitude,
      longitude: input.longitude,
      accuracy_meters: input.accuracyMeters ?? null,
    });
    if (error) throw new ApiError(400, error.message);
    return ok({ recorded: true });
  } catch (error) {
    return handleApiError(error);
  }
}
