import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext(["driver"]);
    const { id } = await context.params;
    const { error } = await createAdminClient().rpc("accept_trip", {
      p_trip_id: id,
      p_driver_id: profile.id,
    });
    if (error) throw new ApiError(409, error.message);
    return ok({ accepted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
