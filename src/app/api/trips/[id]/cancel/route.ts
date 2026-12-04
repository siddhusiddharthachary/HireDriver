import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { cancellationSchema } from "@/lib/validation";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext(["owner"]);
    const { reason } = cancellationSchema.parse(await request.json());
    const { id } = await context.params;
    const { data, error } = await createAdminClient().rpc("cancel_trip_by_owner", {
      p_trip_id: id,
      p_owner_id: profile.id,
      p_reason: reason,
    });
    if (error) throw new ApiError(400, error.message);
    return ok(data as Record<string, unknown>);
  } catch (error) {
    return handleApiError(error);
  }
}
