import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { ACTIVE_TRIP_STATUSES } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminDriverActionSchema } from "@/lib/validation";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile: adminProfile } = await requireApiContext(["admin"]);
    const input = adminDriverActionSchema.parse(await request.json());
    const { id } = await context.params;
    const admin = createAdminClient();
    const { data: driver, error } = await admin
      .from("driver_profiles")
      .select("*")
      .eq("driver_id", id)
      .single();
    if (error || !driver) throw new ApiError(404, "Driver profile not found.");

    if (input.action === "approve" || input.action === "restore") {
      const complete = Boolean(
        driver.license_number && driver.date_of_birth && driver.license_expiry && Number(driver.experience_years) >= 2 &&
          (driver.can_drive_manual || driver.can_drive_automatic) && driver.emergency_contact_name &&
          driver.emergency_contact_phone && driver.profile_photo_path && driver.license_path &&
          driver.identity_path && driver.payout_upi,
      );
      if (!complete) throw new ApiError(400, "Driver verification is incomplete.");
      const today = new Date();
      const minimumBirthDate = new Date(Date.UTC(today.getUTCFullYear() - 21, today.getUTCMonth(), today.getUTCDate()));
      if (new Date(`${driver.date_of_birth}T00:00:00Z`) > minimumBirthDate) {
        throw new ApiError(400, "Drivers must be at least 21 years old for this pilot.");
      }
      if (new Date(driver.license_expiry) < new Date(new Date().toISOString().slice(0, 10))) {
        throw new ApiError(400, "The driving licence is expired.");
      }
      await admin
        .from("profiles")
        .update({ approval_status: "approved", is_available: false, suspension_reason: null })
        .eq("id", id);
      await admin
        .from("driver_profiles")
        .update({ verified_by: adminProfile.id, verified_at: new Date().toISOString(), verification_notes: input.note })
        .eq("driver_id", id);
    } else if (input.action === "reject") {
      await admin
        .from("profiles")
        .update({ approval_status: "rejected", is_available: false, suspension_reason: input.note || "Verification rejected" })
        .eq("id", id);
      await admin.from("driver_profiles").update({ verification_notes: input.note }).eq("driver_id", id);
    } else if (input.action === "suspend") {
      const { count, error: activeTripError } = await admin
        .from("trips")
        .select("id", { count: "exact", head: true })
        .eq("driver_id", id)
        .in("status", [...ACTIVE_TRIP_STATUSES]);
      if (activeTripError) throw activeTripError;
      if ((count ?? 0) > 0) {
        throw new ApiError(409, "Resolve or safely close the driver's active trip before suspending the account.");
      }
      await admin
        .from("profiles")
        .update({ approval_status: "suspended", is_available: false, suspension_reason: input.note || "Suspended pending review" })
        .eq("id", id);
    }

    await admin.from("admin_audit_log").insert({
      admin_id: adminProfile.id,
      action: `driver_${input.action}`,
      entity_type: "driver",
      entity_id: id,
      details: { note: input.note },
    });
    return ok({ updated: true });
  } catch (error) {
    return handleApiError(error);
  }
}
