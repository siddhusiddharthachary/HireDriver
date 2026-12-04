import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <header className="landing-nav container">
        <Link href="/" className="brand" aria-label="HireDriver home"><span className="brand-mark">HD</span><span>HireDriver</span></Link>
        <nav className="nav-actions" aria-label="Account"><Link href="/login" className="button button-ghost">Sign in</Link><Link href="/signup" className="button button-primary">Join closed beta</Link></nav>
      </header>
      <section className="hero container">
        <div className="hero-copy">
          <span className="eyebrow">Your car. A verified driver. Right now.</span>
          <h1>Too tired to drive? Get home in your own car.</h1>
          <p className="hero-text">Request an approved four-wheeler driver, stay inside your vehicle, confirm the trip with start and end OTPs, and share live progress with someone you trust.</p>
          <div className="hero-actions"><Link href="/signup?role=owner" className="button button-primary button-large">Request a driver</Link><Link href="/signup?role=driver" className="button button-secondary button-large">Apply as a driver</Link></div>
          <p className="microcopy">Invite-only Hyderabad West pilot · private cars only · starting at ₹299.</p>
        </div>
        <div className="hero-card" aria-label="HireDriver trip status">
          <div className="mock-phone">
            <div className="mock-topline"><span>Live trip</span><span className="live-dot">●</span></div>
            <div className="mock-shop">Madhapur → Gachibowli</div>
            <div className="mock-row"><span>Vehicle</span><strong>Automatic sedan</strong></div>
            <div className="mock-row"><span>Driver</span><strong>Verified · assigned</strong></div>
            <div className="mock-status"><span className="status-dot" /> Driver is heading to pickup</div>
            <div className="mock-steps"><span className="complete">Paid</span><span className="complete">Matched</span><span className="current">En route</span><span>Home</span></div>
          </div>
        </div>
      </section>
      <section className="section container">
        <div className="section-heading"><span className="eyebrow">One focused workflow</span><h2>Built for the day you have a car but should not drive</h2></div>
        <div className="feature-grid">
          <article className="feature-card"><span className="step-number">01</span><h3>Request immediately</h3><p>Enter pickup, destination, vehicle, transmission, and valid-document declarations.</p></article>
          <article className="feature-card"><span className="step-number">02</span><h3>Meet a verified driver</h3><p>The first approved compatible driver in your pickup zone accepts and travels to you.</p></article>
          <article className="feature-card"><span className="step-number">03</span><h3>Confirm both handoffs</h3><p>Use separate OTPs when driving starts and after you reach the destination and receive the keys.</p></article>
        </div>
      </section>
      <section className="trust-strip"><div className="container trust-grid"><div><strong>Private car</strong><span>no vehicle supplied</span></div><div><strong>2 OTPs</strong><span>start and completion</span></div><div><strong>Verified</strong><span>manual driver review</span></div><div><strong>112</strong><span>emergency-first design</span></div></div></section>
      <footer className="footer container"><span>© {new Date().getFullYear()} HireDriver</span><span className="footer-links"><Link href="/pilot-rules">Pilot rules</Link><Link href="/safety">Safety</Link><Link href="/privacy">Privacy</Link><span>Closed beta — not a public launch.</span></span></footer>
    </main>
  );
}
