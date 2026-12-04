import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Pilot privacy notice" };
export default function PrivacyPage() {
  return <main className="app-main"><div className="container narrow-page"><Link href="/" className="brand"><span className="brand-mark">HD</span><span>HireDriver</span></Link><section className="page-heading"><span className="eyebrow">Controlled pilot</span><h1>Privacy notice</h1><p>What V1 collects, why it is needed, and what must be formalised before any wider launch.</p></section><article className="panel legal-copy">
    <h2>Information collected</h2><p>Account name, email, phone, role, approval state, driver licence details and documents, government photo ID, profile photo, emergency contact, payout UPI, vehicle registration and validity dates, booking addresses, payment reference, OTP-verified timestamps, browser location snapshots, ratings, incidents, evidence, and administrator actions.</p>
    <h2>Why it is used</h2><p>To authenticate participants, verify driver eligibility, match compatible requests, confirm payment, operate trips, share status with a trusted contact, calculate payouts, prevent abuse, and review safety or payment disputes.</p>
    <h2>Access</h2><p>Participants receive operational information needed for their trip. Administrators receive information required for verification, payment, support, payout, and incident handling. Driver documents and incident evidence are private storage objects displayed through short-lived signed links.</p>
    <h2>Location and sharing</h2><p>V1 records location only while an assigned driver keeps the trip page open and enables sharing. A long random share token lets a trusted recipient see route details and the latest recorded point. Participants should not post that link publicly.</p>
    <h2>Retention</h2><p>The intended pilot baseline is 180 days for normal route and timestamp data, with longer retention for payment, payout, safety, fraud, insurer, police, or legal disputes. Implement a formally reviewed deletion schedule and participant request process before public expansion.</p>
    <h2>Data minimisation</h2><p>Do not upload passwords, banking PINs, card data, unrelated people, confidential employer information, or documents beyond what verification and incident handling require. Replace test files before inviting real participants.</p>
    <div className="action-row wrap"><Link href="/pilot-rules" className="button button-secondary">Pilot rules</Link><Link href="/safety" className="button button-secondary">Safety</Link><Link href="/" className="button button-ghost">Back home</Link></div>
  </article></div></main>;
}
