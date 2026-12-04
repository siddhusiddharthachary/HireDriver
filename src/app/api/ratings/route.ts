import { ApiError, handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { getRawTrip } from "@/lib/trips";
import { createAdminClient } from "@/lib/supabase/admin";
import { ratingSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const { profile } = await requireApiContext(["owner", "driver"]);
    const input = ratingSchema.parse(await request.json());
    const trip = await getRawTrip(input.tripId);
    if (trip.status !== "completed") throw new ApiError(400, "Ratings are available after trip completion.");
    const targetId = profile.id === trip.owner_id ? trip.driver_id : profile.id === trip.driver_id ? trip.owner_id : null;
    if (!targetId) throw new ApiError(403, "You cannot rate this trip.");

    const { error } = await createAdminClient().from("ratings").upsert(
      {
        trip_id: trip.id,
        author_id: profile.id,
        target_id: targetId,
        rating: input.rating,
        tags: input.tags,
      },
      { onConflict: "trip_id,author_id" },
    );
    if (error) throw new ApiError(400, error.message);
    return ok({ saved: true });
  } catch (error) {
    return handleApiError(error);
  }
}
