import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { demoPaymentsAllowed, getManualUpiConfig, getPaymentMode } from "@/lib/env";
import { getRawTrip } from "@/lib/trips";
import { formatMoney } from "@/lib/utils";
import { paymentTripSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { profile } = await requireApiContext(["owner"]);
    const { tripId } = paymentTripSchema.parse(await request.json());
    const trip = await getRawTrip(tripId);
    if (trip.owner_id !== profile.id) throw new ApiError(403, "You cannot pay for this trip.");
    if (trip.payment_status === "paid") return ok({ mode: "paid" as const });
    if (!["awaiting_payment", "payment_review"].includes(trip.status)) {
      throw new ApiError(400, "This trip is not awaiting payment.");
    }

    const mode = getPaymentMode();
    if (mode === "demo") {
      if (!demoPaymentsAllowed()) throw new ApiError(403, "Demo payments are disabled in production.");
      return ok({ mode: "demo" as const, amountPaise: trip.total_fare_paise });
    }

    const { upiId, payeeName } = getManualUpiConfig();
    const amount = (trip.total_fare_paise / 100).toFixed(2);
    const params = new URLSearchParams({
      pa: upiId,
      pn: payeeName,
      am: amount,
      cu: "INR",
      tn: `HireDriver trip ${trip.id.slice(0, 8)}`,
    });
    return ok({
      mode: "manual_upi" as const,
      amountPaise: trip.total_fare_paise,
      formattedAmount: formatMoney(trip.total_fare_paise),
      upiId,
      payeeName,
      upiUri: `upi://pay?${params.toString()}`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
