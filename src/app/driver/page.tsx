import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { DriverDashboard } from "@/components/DriverDashboard";
import { requirePageContext } from "@/lib/auth";
export const metadata: Metadata = { title: "Driver dashboard" };
export default async function DriverPage() { const { profile } = await requirePageContext(["driver"]); return <><AppHeader profile={profile} /><DriverDashboard profile={profile} /></>; }
