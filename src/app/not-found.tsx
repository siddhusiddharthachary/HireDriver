import Link from "next/link";
export default function NotFound() { return <main className="center-screen"><section className="empty-card"><div className="empty-icon">404</div><h1>Page not found</h1><p>The link may be invalid, expired, or unavailable to this account.</p><Link href="/dashboard" className="button button-primary">Go to dashboard</Link></section></main>; }
