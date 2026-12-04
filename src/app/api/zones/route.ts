import { handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Zone } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireApiContext();
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("pilot_zones")
      .select("id, name, city, active, sort_order")
      .eq("active", true)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    const zones: Zone[] = (data ?? []).map((zone) => ({
      id: zone.id,
      name: zone.name,
      city: zone.city,
      active: zone.active,
      sortOrder: zone.sort_order,
    }));
    return ok({ zones });
  } catch (error) {
    return handleApiError(error);
  }
}
