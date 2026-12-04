import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext(["admin"]);
    const { id } = await context.params;
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("driver_ledger")
      .update({ status: "paid", paid_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "pending")
      .select("trip_id")
      .single();
    if (error || !data) throw new ApiError(404, "Pending payout entry not found.");
    await admin.from("admin_audit_log").insert({
      admin_id: profile.id,
      action: "driver_payout_paid",
      entity_type: "ledger",
      entity_id: id,
      details: { trip_id: data.trip_id },
    });
    return ok({ paid: true });
  } catch (error) {
    return handleApiError(error);
  }
}
