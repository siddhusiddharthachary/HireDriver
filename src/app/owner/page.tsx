import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { OwnerDashboard } from "@/components/OwnerDashboard";
import { requirePageContext } from "@/lib/auth";
export const metadata: Metadata = { title: "Owner dashboard" };
export default async function OwnerPage() { const { profile } = await requirePageContext(["owner"]); return <><AppHeader profile={profile} /><OwnerDashboard profile={profile} /></>; }
