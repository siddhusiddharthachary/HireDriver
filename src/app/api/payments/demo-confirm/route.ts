import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { demoPaymentsAllowed, getPaymentMode } from "@/lib/env";
import { getRawTrip } from "@/lib/trips";
import { createAdminClient } from "@/lib/supabase/admin";
import { paymentTripSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { profile } = await requireApiContext(["owner"]);
    if (getPaymentMode() !== "demo" || !demoPaymentsAllowed()) {
      throw new ApiError(403, "Demo payments are not enabled.");
    }
    const { tripId } = paymentTripSchema.parse(await request.json());
    const trip = await getRawTrip(tripId);
    if (trip.owner_id !== profile.id) throw new ApiError(403, "You cannot pay for this trip.");
    const { error } = await createAdminClient().rpc("activate_paid_trip", {
      p_trip_id: tripId,
      p_provider: "demo",
      p_manual_utr: null,
      p_verified_by: null,
      p_raw_metadata: { local_demo: true },
    });
    if (error) throw new ApiError(400, error.message);
    return ok({ paid: true });
  } catch (error) {
    return handleApiError(error);
  }
}
