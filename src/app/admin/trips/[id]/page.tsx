import type { Metadata } from "next";
import { AdminTripDetail } from "@/components/AdminTripDetail";
import { AppHeader } from "@/components/AppHeader";
import { requirePageContext } from "@/lib/auth";
export const metadata: Metadata = { title: "Admin trip view" };
export default async function AdminTripPage({ params }: { params: Promise<{ id: string }> }) { const { profile } = await requirePageContext(["admin"]); const { id } = await params; return <><AppHeader profile={profile} /><AdminTripDetail tripId={id} /></>; }
