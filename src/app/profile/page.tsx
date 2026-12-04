import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { DriverVerificationForm } from "@/components/DriverVerificationForm";
import { ProfileForm } from "@/components/ProfileForm";
import { requirePageContext } from "@/lib/auth";
export const metadata: Metadata = { title: "Profile" };
export default async function ProfilePage() { const { profile } = await requirePageContext(); return <><AppHeader profile={profile} /><main className="app-main container narrow-page"><section className="page-heading"><span className="eyebrow">Account and verification</span><h1>Your profile</h1><p>Keep participant, licence, emergency-contact, and payout details current.</p></section><div className="profile-stack"><ProfileForm profile={profile} />{profile.role === "driver" && <DriverVerificationForm profile={profile} />}</div></main></>; }
