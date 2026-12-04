import { handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { getTripDetail } from "@/lib/trips";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext();
    const { id } = await context.params;
    return ok({ trip: await getTripDetail(id, profile) });
  } catch (error) {
    return handleApiError(error);
  }
}
