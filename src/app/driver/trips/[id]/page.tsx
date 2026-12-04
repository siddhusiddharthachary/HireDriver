import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { DriverTripDetail } from "@/components/DriverTripDetail";
import { requirePageContext } from "@/lib/auth";
export const metadata: Metadata = { title: "Driver assignment" };
export default async function DriverTripPage({ params }: { params: Promise<{ id: string }> }) { const { profile } = await requirePageContext(["driver"]); const { id } = await params; return <><AppHeader profile={profile} /><DriverTripDetail tripId={id} /></>; }
