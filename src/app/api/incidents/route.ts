import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { INCIDENT_EVIDENCE_BUCKET } from "@/lib/constants";
import { assertTripAccess, getRawTrip } from "@/lib/trips";
import { createAdminClient } from "@/lib/supabase/admin";
import { incidentSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { profile } = await requireApiContext(["owner", "driver"]);
    const input = incidentSchema.parse(await request.json());
    const trip = await getRawTrip(input.tripId);
    assertTripAccess(trip, profile);

    const admin = createAdminClient();
    for (const path of input.evidencePaths) {
      if (!path.startsWith(`${profile.id}/`)) throw new ApiError(400, "Invalid evidence path.");
      const { data } = await admin.storage.from(INCIDENT_EVIDENCE_BUCKET).createSignedUrl(path, 30);
      if (!data?.signedUrl) throw new ApiError(400, "Upload incident evidence before submitting.");
    }

    const { data, error } = await admin
      .from("incidents")
      .insert({
        trip_id: input.tripId,
        reporter_id: profile.id,
        category: input.category,
        description: input.description,
        emergency_services_contacted: input.emergencyServicesContacted,
        police_reference: input.policeReference,
        insurer_reference: input.insurerReference,
        evidence_paths: input.evidencePaths,
      })
      .select("id")
      .single();
    if (error) throw new ApiError(400, error.message);

    if (!["completed", "cancelled", "vehicle_unsafe", "safety_refused"].includes(trip.status)) {
      await admin.from("trips").update({ status: "disputed" }).eq("id", input.tripId);
      if (trip.driver_id) await admin.from("profiles").update({ is_available: false }).eq("id", trip.driver_id);
    }
    return ok({ incidentId: data.id }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
