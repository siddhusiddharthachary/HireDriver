import { redirect } from "next/navigation";
import { requirePageContext } from "@/lib/auth";
export default async function DashboardRouterPage() { const { profile } = await requirePageContext(); if (profile.role === "admin") redirect("/admin"); if (profile.role === "driver") redirect("/driver"); redirect("/owner"); }
