import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { NewTripForm } from "@/components/NewTripForm";
import { requirePageContext } from "@/lib/auth";
export const metadata: Metadata = { title: "Request a driver" };
export default async function NewTripPage() { const { profile } = await requirePageContext(["owner"]); return <><AppHeader profile={profile} /><main className="app-main container narrow-page"><section className="page-heading"><span className="eyebrow">Immediate booking</span><h1>Request a driver</h1><p>For private four-wheelers only. You or an authorised adult must remain inside the car throughout the trip.</p></section><NewTripForm /></main></>; }
