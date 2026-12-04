import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AppHeader } from "@/components/AppHeader";
import { requirePageContext } from "@/lib/auth";
export const metadata: Metadata = { title: "Admin control room" };
export default async function AdminPage() { const { profile } = await requirePageContext(["admin"]); return <><AppHeader profile={profile} /><AdminDashboard /></>; }
