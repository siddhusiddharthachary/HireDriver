import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { otpSchema } from "@/lib/validation";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { profile } = await requireApiContext(["driver"]);
    const { otp } = otpSchema.parse(await request.json());
    const { id } = await context.params;
    const { data, error } = await createAdminClient().rpc("complete_trip", {
      p_trip_id: id,
      p_driver_id: profile.id,
      p_otp: otp,
    });
    if (error) throw new ApiError(400, error.message);
    const result = data as { ok: boolean; error?: string };
    if (!result.ok) throw new ApiError(400, result.error || "Incorrect OTP.");
    return ok({ completed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
