import { ApiError, handleApiError, ok } from "@/lib/api";
import { mapProfile, requireApiContext } from "@/lib/auth";
import { DRIVER_DOCUMENT_BUCKET } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DriverVerification } from "@/lib/types";
import { updateProfileSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

interface RawDriver {
  driver_id: string;
  license_number: string;
  date_of_birth: string | null;
  license_expiry: string | null;
  experience_years: number | null;
  can_drive_manual: boolean;
  can_drive_automatic: boolean;
  can_drive_ev: boolean;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  payout_upi: string;
  profile_photo_path: string | null;
  license_path: string | null;
  identity_path: string | null;
  verification_notes: string | null;
  verified_at: string | null;
}

function driverComplete(raw: RawDriver) {
  return Boolean(
    raw.license_number &&
      raw.date_of_birth &&
      raw.license_expiry &&
      raw.experience_years !== null &&
      (raw.can_drive_manual || raw.can_drive_automatic) &&
      raw.emergency_contact_name &&
      raw.emergency_contact_phone &&
      raw.payout_upi &&
      raw.profile_photo_path &&
      raw.license_path &&
      raw.identity_path,
  );
}

async function signedUrl(path: string | null) {
  if (!path) return null;
  const admin = createAdminClient();
  const { data } = await admin.storage.from(DRIVER_DOCUMENT_BUCKET).createSignedUrl(path, 10 * 60);
  return data?.signedUrl ?? null;
}

export async function GET() {
  try {
    const { profile } = await requireApiContext();
    if (profile.role !== "driver") return ok({ profile, driverVerification: null });
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("driver_profiles")
      .select(
        "driver_id, license_number, date_of_birth, license_expiry, experience_years, can_drive_manual, can_drive_automatic, can_drive_ev, emergency_contact_name, emergency_contact_phone, payout_upi, profile_photo_path, license_path, identity_path, verification_notes, verified_at",
      )
      .eq("driver_id", profile.id)
      .single();
    if (error || !data) throw new ApiError(404, "Driver verification profile not found.");
    const raw = data as RawDriver;
    const verification: DriverVerification = {
      driverId: raw.driver_id,
      licenseNumber: raw.license_number,
      dateOfBirth: raw.date_of_birth ?? "",
      licenseExpiry: raw.license_expiry ?? "",
      experienceYears: raw.experience_years ?? 2,
      canDriveManual: raw.can_drive_manual,
      canDriveAutomatic: raw.can_drive_automatic,
      canDriveEv: raw.can_drive_ev,
      emergencyContactName: raw.emergency_contact_name,
      emergencyContactPhone: raw.emergency_contact_phone,
      payoutUpi: raw.payout_upi,
      profilePhotoPath: raw.profile_photo_path,
      licensePath: raw.license_path,
      identityPath: raw.identity_path,
      verificationNotes: raw.verification_notes,
      verifiedAt: raw.verified_at,
      complete: driverComplete(raw),
      profilePhotoUrl: await signedUrl(raw.profile_photo_path),
      licenseUrl: await signedUrl(raw.license_path),
      identityUrl: await signedUrl(raw.identity_path),
    };
    return ok({ profile, driverVerification: verification });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const { profile } = await requireApiContext();
    const input = updateProfileSchema.parse(await request.json());
    const admin = createAdminClient();

    const { data, error } = await admin
      .from("profiles")
      .update({ full_name: input.fullName, phone: input.phone })
      .eq("id", profile.id)
      .select(
        "id, full_name, phone, role, approval_status, is_available, reliability_strikes, current_zone_id, suspension_reason, created_at",
      )
      .single();
    if (error || !data) throw new ApiError(400, error?.message || "Could not update profile.");

    let updated = mapProfile(data as Parameters<typeof mapProfile>[0]);
    if (profile.role === "driver" && typeof input.isAvailable === "boolean") {
      const { data: rpcData, error: rpcError } = await admin.rpc("set_driver_availability", {
        p_driver_id: profile.id,
        p_available: input.isAvailable,
        p_zone_id: input.currentZoneId ?? null,
      });
      if (rpcError) throw new ApiError(400, rpcError.message);
      updated = mapProfile(rpcData as Parameters<typeof mapProfile>[0]);
    }

    return ok({ profile: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
