import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { cancellationSchema } from "@/lib/validation";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext(["driver"]);
    const { reason } = cancellationSchema.parse(await request.json());
    const { id } = await context.params;
    const { error } = await createAdminClient().rpc("driver_release_trip", {
      p_trip_id: id,
      p_driver_id: profile.id,
      p_reason: reason,
    });
    if (error) throw new ApiError(400, error.message);
    return ok({ released: true });
  } catch (error) {
    return handleApiError(error);
  }
}
