import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type HealthFailure = {
  category: "configuration" | "tls" | "network" | "authentication" | "schema" | "database" | "unknown";
  code: string;
  message: string;
};

function extractCode(error: unknown): string {
  if (!error || typeof error !== "object") return "UNKNOWN";

  const directCode =
    "code" in error && typeof error.code === "string" ? error.code : "";
  const cause =
    "cause" in error && error.cause && typeof error.cause === "object"
      ? error.cause
      : null;
  const causeCode =
    cause && "code" in cause && typeof cause.code === "string"
      ? cause.code
      : "";

  return causeCode || directCode || "UNKNOWN";
}

function extractMessage(error: unknown): string {
  if (error instanceof Error) {
    const cause = error.cause;
    const causeMessage =
      cause &&
      typeof cause === "object" &&
      "message" in cause &&
      typeof cause.message === "string"
        ? cause.message
        : "";

    return [error.message, causeMessage].filter(Boolean).join(" | ");
  }

  if (error && typeof error === "object" && "message" in error) {
    return String(error.message);
  }

  return String(error);
}

function classifyFailure(error: unknown): HealthFailure {
  const code = extractCode(error);
  const message = extractMessage(error);
  const normalized = message.toLowerCase();

  if (normalized.includes("missing required environment variable")) {
    return { category: "configuration", code, message };
  }

  if (
    code === "SELF_SIGNED_CERT_IN_CHAIN" ||
    code === "DEPTH_ZERO_SELF_SIGNED_CERT" ||
    code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" ||
    normalized.includes("self-signed certificate") ||
    normalized.includes("self signed certificate")
  ) {
    return { category: "tls", code, message };
  }

  if (
    code === "ENOTFOUND" ||
    code === "ETIMEDOUT" ||
    code === "ECONNRESET" ||
    code === "ECONNREFUSED" ||
    code === "UND_ERR_CONNECT_TIMEOUT" ||
    normalized.includes("fetch failed") ||
    normalized.includes("timeout")
  ) {
    return { category: "network", code, message };
  }

  if (
    code === "401" ||
    code === "403" ||
    normalized.includes("invalid api key") ||
    normalized.includes("unauthorized") ||
    normalized.includes("forbidden")
  ) {
    return { category: "authentication", code, message };
  }

  if (
    code === "42P01" ||
    code === "PGRST205" ||
    normalized.includes("pilot_zones") ||
    normalized.includes("relation")
  ) {
    return { category: "schema", code, message };
  }

  if (code !== "UNKNOWN") {
    return { category: "database", code, message };
  }

  return { category: "unknown", code, message };
}

export async function GET() {
  const started = Date.now();

  try {
    const { count, error } = await createAdminClient()
      .from("pilot_zones")
      .select("id", { head: true, count: "exact" });

    if (error) throw error;

    return NextResponse.json(
      {
        ok: true,
        status: "ok",
        service: "HireDriver",
        database: "reachable",
        pilotZonesTable: "readable",
        pilotZoneCount: count ?? 0,
        responseTimeMs: Date.now() - started,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    const failure = classifyFailure(error);

    console.error("HireDriver health check failed", {
      category: failure.category,
      code: failure.code,
      message: failure.message,
    });

    return NextResponse.json(
      {
        ok: false,
        status: "degraded",
        service: "HireDriver",
        database: "unavailable",
        diagnostic:
          process.env.NODE_ENV === "production"
            ? { category: failure.category, code: failure.code }
            : failure,
        responseTimeMs: Date.now() - started,
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
