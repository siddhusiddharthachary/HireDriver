import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  try {
    const { error } = await createAdminClient().from("pilot_zones").select("id", { head: true, count: "exact" });
    if (error) throw error;
    return NextResponse.json({
      ok: true,
      status: "ok",
      service: "HireDriver",
      database: "reachable",
      responseTimeMs: Date.now() - started,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Health check failed", error);
    return NextResponse.json(
      {
        ok: false,
        status: "degraded",
        service: "HireDriver",
        database: "unavailable",
        responseTimeMs: Date.now() - started,
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
