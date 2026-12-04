import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { adminPaymentActionSchema } from "@/lib/validation";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext(["admin"]);
    const input = adminPaymentActionSchema.parse(await request.json());
    const { id } = await context.params;
    const admin = createAdminClient();
    const { data: payment, error } = await admin.from("payments").select("*").eq("id", id).single();
    if (error || !payment) throw new ApiError(404, "Payment not found.");

    const { data: trip, error: tripError } = await admin
      .from("trips")
      .select("status")
      .eq("id", payment.trip_id)
      .single();
    if (tripError || !trip) throw new ApiError(404, "Trip not found for this payment.");

    if (input.action === "approve") {
      if (payment.status !== "submitted") {
        throw new ApiError(409, "Only a submitted payment can be approved.");
      }
      if (trip.status === "cancelled") {
        await admin
          .from("payments")
          .update({
            status: "refund_pending",
            refund_amount_paise: payment.amount_paise,
            verified_by: profile.id,
            verified_at: new Date().toISOString(),
          })
          .eq("id", id);
        await admin.from("trips").update({ payment_status: "refund_pending" }).eq("id", payment.trip_id);
      } else {
        const { error: rpcError } = await admin.rpc("activate_paid_trip", {
          p_trip_id: payment.trip_id,
          p_provider: "manual_upi",
          p_manual_utr: payment.manual_utr,
          p_verified_by: profile.id,
          p_raw_metadata: { approved_by_admin: true },
        });
        if (rpcError) throw new ApiError(400, rpcError.message);
      }
    } else if (input.action === "reject") {
      if (payment.status !== "submitted") {
        throw new ApiError(409, "Only a submitted payment can be rejected.");
      }
      await admin.from("payments").update({ status: "failed", verified_by: profile.id, verified_at: new Date().toISOString() }).eq("id", id);
      await admin
        .from("trips")
        .update(trip.status === "cancelled" ? { payment_status: "failed" } : { status: "awaiting_payment", payment_status: "failed" })
        .eq("id", payment.trip_id);
    } else if (input.action === "refund_completed") {
      if (payment.status !== "refund_pending" || payment.refund_amount_paise <= 0) {
        throw new ApiError(409, "This payment does not have a pending refund.");
      }
      const finalStatus = payment.refund_amount_paise >= payment.amount_paise ? "refunded" : "partially_refunded";
      await admin.from("payments").update({ status: finalStatus, verified_by: profile.id, verified_at: new Date().toISOString() }).eq("id", id);
      await admin.from("trips").update({ payment_status: finalStatus }).eq("id", payment.trip_id);
    } else {
      if (payment.status !== "refund_pending") {
        throw new ApiError(409, "This payment is not waiting for a refund.");
      }
      await admin.from("payments").update({ status: "refund_pending" }).eq("id", id);
    }

    await admin.from("admin_audit_log").insert({
      admin_id: profile.id,
      action: `payment_${input.action}`,
      entity_type: "payment",
      entity_id: id,
      details: { trip_id: payment.trip_id },
    });
    return ok({ updated: true });
  } catch (error) {
    return handleApiError(error);
  }
}
