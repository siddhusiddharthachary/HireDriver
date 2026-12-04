"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { classNames } from "@/lib/utils";

export function AppHeader({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const home = profile.role === "admin" ? "/admin" : profile.role === "driver" ? "/driver" : "/owner";

  async function signOut() {
    setSigningOut(true);
    await createClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="app-header">
      <div className="container app-header-inner">
        <Link href={home} className="brand">
          <span className="brand-mark">HD</span>
          <span>HireDriver</span>
        </Link>
        <nav className="app-nav" aria-label="Application navigation">
          <Link href={home} className={classNames("app-nav-link", pathname === home && "active")}>Dashboard</Link>
          {profile.role === "owner" && (
            <Link href="/owner/trips/new" className={classNames("app-nav-link", pathname === "/owner/trips/new" && "active")}>Request driver</Link>
          )}
          <Link href="/safety" className={classNames("app-nav-link", pathname === "/safety" && "active")}>Safety</Link>
          <Link href="/profile" className={classNames("app-nav-link", pathname === "/profile" && "active")}>Profile</Link>
        </nav>
        <div className="header-user">
          <div className="header-user-copy">
            <strong>{profile.fullName}</strong>
            <span>{profile.role}</span>
          </div>
          <button className="button button-ghost button-small" type="button" onClick={signOut} disabled={signingOut}>
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
    </header>
  );
}
