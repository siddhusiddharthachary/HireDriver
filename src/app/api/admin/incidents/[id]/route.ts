import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminIncidentActionSchema } from "@/lib/validation";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext(["admin"]);
    const input = adminIncidentActionSchema.parse(await request.json());
    const { id } = await context.params;
    const admin = createAdminClient();
    const { data: incident, error } = await admin.from("incidents").select("trip_id").eq("id", id).single();
    if (error || !incident) throw new ApiError(404, "Incident not found.");
    await admin
      .from("incidents")
      .update({
        status: input.action === "resolve" ? "resolved" : "dismissed",
        resolution_note: input.note,
        resolved_by: profile.id,
        resolved_at: new Date().toISOString(),
      })
      .eq("id", id);
    const { data: trip } = await admin.from("trips").select("status, driver_id").eq("id", incident.trip_id).single();
    if (trip?.status === "disputed") {
      await admin
        .from("trips")
        .update({
          status: "safety_refused",
          safety_reason: input.note || `Incident ${input.action} by administrator`,
          cancelled_at: new Date().toISOString(),
        })
        .eq("id", incident.trip_id);
      if (trip.driver_id) await admin.from("profiles").update({ is_available: false }).eq("id", trip.driver_id);
    }

    await admin.from("admin_audit_log").insert({
      admin_id: profile.id,
      action: `incident_${input.action}`,
      entity_type: "incident",
      entity_id: id,
      details: { trip_id: incident.trip_id, note: input.note },
    });
    return ok({ updated: true });
  } catch (error) {
    return handleApiError(error);
  }
}
