import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { getPaymentMode } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { manualPaymentSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { profile } = await requireApiContext(["owner"]);
    if (getPaymentMode() !== "manual_upi") throw new ApiError(400, "Manual UPI is not enabled.");
    const input = manualPaymentSchema.parse(await request.json());
    const { error } = await createAdminClient().rpc("submit_manual_payment", {
      p_trip_id: input.tripId,
      p_owner_id: profile.id,
      p_utr: input.utr,
    });
    if (error) throw new ApiError(400, error.message);
    return ok({ submitted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
