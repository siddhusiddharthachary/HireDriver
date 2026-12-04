import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { DRIVER_DOCUMENT_BUCKET } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateDriverVerificationSchema } from "@/lib/validation";

async function ensureUploaded(path: string, driverId: string) {
  if (!path.startsWith(`${driverId}/`)) throw new ApiError(400, "Invalid driver-document path.");
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from(DRIVER_DOCUMENT_BUCKET).createSignedUrl(path, 30);
  if (error || !data?.signedUrl) throw new ApiError(400, "Upload all required verification files first.");
}

export async function PUT(request: Request) {
  try {
    const { profile } = await requireApiContext(["driver"]);
    const input = updateDriverVerificationSchema.parse(await request.json());
    const today = new Date();
    const minimumBirthDate = new Date(Date.UTC(today.getUTCFullYear() - 21, today.getUTCMonth(), today.getUTCDate()));
    if (new Date(`${input.dateOfBirth}T00:00:00Z`) > minimumBirthDate) {
      throw new ApiError(400, "Drivers must be at least 21 years old for this pilot.");
    }
    if (new Date(input.licenseExpiry) < new Date(new Date().toISOString().slice(0, 10))) {
      throw new ApiError(400, "The driving licence is expired.");
    }

    await Promise.all([
      ensureUploaded(input.profilePhotoPath, profile.id),
      ensureUploaded(input.licensePath, profile.id),
      ensureUploaded(input.identityPath, profile.id),
    ]);

    const admin = createAdminClient();
    const { data: previous, error: previousError } = await admin
      .from("driver_profiles")
      .select("profile_photo_path, license_path, identity_path")
      .eq("driver_id", profile.id)
      .single();
    if (previousError || !previous) throw new ApiError(404, "Driver verification profile not found.");

    const { error } = await admin
      .from("driver_profiles")
      .update({
        license_number: input.licenseNumber,
        date_of_birth: input.dateOfBirth,
        license_expiry: input.licenseExpiry,
        experience_years: input.experienceYears,
        can_drive_manual: input.canDriveManual,
        can_drive_automatic: input.canDriveAutomatic,
        can_drive_ev: input.canDriveEv,
        emergency_contact_name: input.emergencyContactName,
        emergency_contact_phone: input.emergencyContactPhone,
        payout_upi: input.payoutUpi,
        profile_photo_path: input.profilePhotoPath,
        license_path: input.licensePath,
        identity_path: input.identityPath,
        verified_by: null,
        verified_at: null,
      })
      .eq("driver_id", profile.id);
    if (error) throw new ApiError(400, error.message);

    if (profile.approvalStatus !== "suspended") {
      await admin
        .from("profiles")
        .update({ approval_status: "pending", is_available: false, suspension_reason: null })
        .eq("id", profile.id);
    } else {
      await admin.from("profiles").update({ is_available: false }).eq("id", profile.id);
    }

    const currentPaths = new Set([input.profilePhotoPath, input.licensePath, input.identityPath]);
    const obsoletePaths = [previous.profile_photo_path, previous.license_path, previous.identity_path]
      .filter((path): path is string => Boolean(path) && !currentPaths.has(path as string));
    if (obsoletePaths.length) {
      const { error: cleanupError } = await admin.storage.from(DRIVER_DOCUMENT_BUCKET).remove(obsoletePaths);
      if (cleanupError) console.warn("Could not remove superseded driver documents", cleanupError);
    }

    return ok({ saved: true });
  } catch (error) {
    return handleApiError(error);
  }
}
