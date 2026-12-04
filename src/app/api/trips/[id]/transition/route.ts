import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { transitionTripSchema } from "@/lib/validation";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext(["driver"]);
    const input = transitionTripSchema.parse(await request.json());
    const { id } = await context.params;
    const { error } = await createAdminClient().rpc("transition_trip", {
      p_trip_id: id,
      p_driver_id: profile.id,
      p_new_status: input.status,
    });
    if (error) throw new ApiError(400, error.message);
    return ok({ changed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
