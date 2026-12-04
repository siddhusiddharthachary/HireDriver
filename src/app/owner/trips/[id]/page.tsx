import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { OwnerTripDetail } from "@/components/OwnerTripDetail";
import { requirePageContext } from "@/lib/auth";
export const metadata: Metadata = { title: "Trip details" };
export default async function OwnerTripPage({ params }: { params: Promise<{ id: string }> }) { const { profile } = await requirePageContext(["owner"]); const { id } = await params; return <><AppHeader profile={profile} /><OwnerTripDetail tripId={id} /></>; }
