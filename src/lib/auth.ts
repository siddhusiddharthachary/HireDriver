import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api";
import type { AppRole, Profile } from "@/lib/types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient as createServerClient } from "@/lib/supabase/server";

interface RawProfile {
  id: string;
  full_name: string;
  phone: string;
  role: AppRole;
  approval_status: Profile["approvalStatus"];
  is_available: boolean;
  reliability_strikes: number;
  current_zone_id: string | null;
  suspension_reason: string | null;
  created_at: string;
}

export function mapProfile(raw: RawProfile): Profile {
  return {
    id: raw.id,
    fullName: raw.full_name,
    phone: raw.phone,
    role: raw.role,
    approvalStatus: raw.approval_status,
    isAvailable: raw.is_available,
    reliabilityStrikes: raw.reliability_strikes,
    currentZoneId: raw.current_zone_id,
    suspensionReason: raw.suspension_reason,
    createdAt: raw.created_at,
  };
}

export async function loadProfile(userId: string): Promise<Profile> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select(
      "id, full_name, phone, role, approval_status, is_available, reliability_strikes, current_zone_id, suspension_reason, created_at",
    )
    .eq("id", userId)
    .single();

  if (error || !data) {
    throw new ApiError(403, "Your account profile is not ready. Please sign out and register again.");
  }

  return mapProfile(data as RawProfile);
}

export async function requireApiContext(allowedRoles?: AppRole[]) {
  const supabase = await createServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new ApiError(401, "Please sign in to continue.");

  const profile = await loadProfile(user.id);
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    throw new ApiError(403, "You do not have permission to perform this action.");
  }
  if (profile.approvalStatus === "suspended") {
    throw new ApiError(403, profile.suspensionReason || "This account is suspended pending review.");
  }

  return { user, profile };
}

export async function requirePageContext(allowedRoles?: AppRole[]) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await loadProfile(user.id).catch(() => {
    redirect("/login?error=profile");
  });

  if (allowedRoles && !allowedRoles.includes(profile.role)) redirect("/dashboard");
  return { user, profile };
}
