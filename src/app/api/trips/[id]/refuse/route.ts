import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { INCIDENT_EVIDENCE_BUCKET } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { refusalSchema } from "@/lib/validation";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext(["driver"]);
    const input = refusalSchema.parse(await request.json());
    const { id } = await context.params;
    for (const path of input.evidencePaths) {
      if (!path.startsWith(`${profile.id}/`)) throw new ApiError(400, "Invalid evidence path.");
      const { data } = await createAdminClient().storage.from(INCIDENT_EVIDENCE_BUCKET).createSignedUrl(path, 30);
      if (!data?.signedUrl) throw new ApiError(400, "Upload the evidence before submitting the refusal.");
    }
    const admin = createAdminClient();
    const { error } = await admin.rpc("refuse_trip_for_safety", {
      p_trip_id: id,
      p_driver_id: profile.id,
      p_type: input.type,
      p_reason: input.reason,
    });
    if (error) throw new ApiError(400, error.message);

    const { error: incidentError } = await admin.from("incidents").insert({
      trip_id: id,
      reporter_id: profile.id,
      category: input.type === "vehicle_unsafe" ? "unsafe_vehicle" : "aggressive_behavior",
      description: input.reason,
      evidence_paths: input.evidencePaths,
    });
    if (incidentError) throw new ApiError(400, incidentError.message);
    return ok({ refused: true });
  } catch (error) {
    return handleApiError(error);
  }
}
