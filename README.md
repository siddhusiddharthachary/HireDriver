# HireDriver V1

HireDriver is an invite-only, on-demand driver marketplace for a customer who already has a private four-wheeler but does not want to drive it for a particular trip. An approved driver travels to the pickup point and drives the customer's car while the customer or an authorised adult remains inside the vehicle.

This repository contains a complete closed-beta V1:

- Owner, driver and administrator accounts
- Driver identity, licence and capability verification
- Immediate trip requests within Hyderabad West pilot zones
- Manual/automatic/EV compatibility matching
- First-eligible-driver acceptance
- Fixed local and extended fare tiers
- Demo payments for local testing and manual UPI for the pilot
- Separate start and completion OTPs
- Driver live-location snapshots while the trip screen is open
- Trusted trip-sharing links
- Cancellation, release and safety-refusal workflows
- Incident reports with private evidence uploads
- Mutual ratings
- Driver earnings and administrator payout tracking
- Private Supabase storage, Row-Level Security and server-only mutations
- Installable Progressive Web App (PWA)
- Netlify deployment configuration

> **Launch boundary:** this is a controlled technical and operational beta, not authorization to operate a public mobility service. Before carrying real public traffic, obtain written legal/transport classification and appropriate insurance for Telangana, complete formal driver background verification, publish reviewed terms/privacy documents, and establish staffed incident support.

## V1 operating rules

| Area | Frozen V1 decision |
|---|---|
| Participants | Customer/authorised adult must remain inside the car for the complete trip |
| Booking | Immediate requests only; no scheduled bookings |
| Geography | HITEC City, Madhapur, Kondapur, Gachibowli, Financial District and Jubilee Hills |
| Vehicle | Private LMV, 2–7 seats, valid insurance, valid PUC for non-EVs |
| Driver | Invite-only, 21+, at least two years' experience, valid licence, manual admin approval |
| Matching | First compatible approved driver who is online in the pickup zone |
| Local fare | ₹299, declared by owner as up to 10 km and 60 minutes |
| Extended fare | ₹449, declared by owner as up to 20 km and 90 minutes |
| Night fee | ₹100 for requests created from 10:00 p.m. through 5:59 a.m. India time |
| Revenue split | Driver receives 80% of base fare plus the complete night fee; platform receives 20% of base fare |
| Waiting fee | None in V1 |
| Payment | Online only; demo locally, manual UPI in the closed beta |
| Start/end | Separate four-digit OTPs; five failures cause a ten-minute lock |
| Destination changes | Not supported after the trip starts |
| Cancellation | Free while searching or within two minutes of assignment; otherwise ₹99, with 80% credited to driver |
| Unsafe vehicle | Driver may refuse after arrival/check; ₹99 arrival compensation and remaining paid fare queued for refund |
| Support | Manual administrator review, incident record and emergency-call shortcut to 112 |

The complete answers to all 30 product questions are in [`docs/SRD.md`](docs/SRD.md).

## Technology

- **Frontend/server:** Next.js App Router, React, TypeScript
- **Authentication/database/storage:** Supabase
- **Validation:** Zod plus PostgreSQL constraints
- **Hosting:** Netlify
- **Application form:** responsive PWA; one codebase for desktop, Android and iPhone home-screen installation

## Repository structure

```text
HireDriver-V1/
├── public/                       PWA manifest and icons
├── scripts/                      Setup, environment and verification scripts
├── src/
│   ├── app/                      Pages and server API route handlers
│   ├── components/               Owner, driver and admin UI
│   └── lib/                      Auth, Supabase, validation and trip mapping
├── supabase/
│   ├── migrations/001_initial.sql
│   ├── seed.sql
│   ├── smoke_test.sql
│   ├── make_admin.sql
│   └── maintenance.sql
├── docs/                         Product, deployment, testing and operations docs
├── .env.example
├── netlify.toml
└── package.json
```

A complete generated tree is available in [`FILE_TREE.txt`](FILE_TREE.txt).

# Personal-laptop setup

The commands below use Windows PowerShell and `npm.cmd`, which also works when PowerShell blocks the `npm.ps1` wrapper.

## 1. Prerequisites

Install:

- Node.js 22 LTS or any supported version at least 20.9
- Git for Windows
- Visual Studio Code

Verify:

```powershell
node --version
npm.cmd --version
git --version
```

## 2. Extract and install

Extract the ZIP so `package.json` is directly under:

```text
C:\Projects\HireDriver
```

Then run:

```powershell
Set-Location "C:\Projects\HireDriver"
npm.cmd install
```

`npm install` creates `package-lock.json`; commit that generated lockfile to GitHub.

## 3. Create the Supabase backend

Create a personal Supabase Free project in the closest available India region. If your Free account already has two active projects, pause or delete an unused project first.

In Supabase **SQL Editor**, run these files exactly once and in this order:

```text
1. supabase/migrations/001_initial.sql
2. supabase/seed.sql
3. supabase/smoke_test.sql
```

The final query must display:

```text
HireDriver database smoke test passed
active_zones = 6
```

Do not rerun the initial migration after it succeeds. It is designed for a fresh project.

## 4. Configure local authentication

In Supabase:

```text
Authentication → URL Configuration
```

Use:

```text
Site URL:       http://localhost:3000
Redirect URL:   http://localhost:3000/auth/callback
```

For the initial three-account test:

```text
Authentication → Sign In / Providers → Email
Email provider: enabled
Allow signups:  enabled
Confirm email:  disabled temporarily
```

Before inviting real users, configure a custom SMTP provider and enable email confirmation.

## 5. Create `.env.local`

```powershell
Copy-Item ".env.example" ".env.local"
```

Open `.env.local` and replace every placeholder:

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000

NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_REAL_KEY
SUPABASE_SERVICE_ROLE_KEY=sb_secret_REPLACE_ME

PAYMENT_MODE=demo
ALLOW_PRODUCTION_DEMO_PAYMENTS=false

MANUAL_UPI_ID=your-upi-id@bank
MANUAL_UPI_PAYEE_NAME=HireDriver

NEXT_PUBLIC_SUPPORT_PHONE=+91YOUR_SUPPORT_NUMBER
NEXT_PUBLIC_SUPPORT_EMAIL=YOUR_SUPPORT_EMAIL
```

Important:

- The Supabase URL must be the project root only—do not append `/rest/v1`, `/auth/v1` or `/storage/v1`.
- Never expose or commit `SUPABASE_SERVICE_ROLE_KEY`.
- `.env.local` is ignored by Git.

## 6. Verify and run

```powershell
npm.cmd run env:check
npm.cmd run static:audit
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
npm.cmd run dev
```

Or run the complete verification command:

```powershell
npm.cmd run verify
```

`scripts\verify.ps1` is an optional wrapper when your personal PowerShell execution policy permits local scripts.

Open:

```text
http://localhost:3000
http://localhost:3000/api/health
```

Healthy response:

```json
{
  "ok": true,
  "status": "ok",
  "service": "HireDriver",
  "database": "reachable"
}
```

## 7. Create the administrator

1. Register normally as an owner.
2. Open `supabase/make_admin.sql`.
3. Replace both occurrences of `YOUR_ADMIN_EMAIL@example.com`.
4. Run it in Supabase SQL Editor.
5. Sign out and sign back in.

You should be redirected to `/admin`.

## 8. Test with three accounts

Use separate browsers/profiles:

- Administrator
- Owner
- Driver

Minimum successful flow:

1. Driver registers and uploads profile photo, driving licence and identity document.
2. Administrator reviews and approves the driver.
3. Driver chooses a pickup zone and goes online.
4. Owner creates a request and uses local demo payment.
5. Driver accepts, goes en route, arrives and completes the vehicle check.
6. Owner gives the start OTP.
7. Driver enables location sharing while the trip page remains open.
8. Owner gives the end OTP at destination.
9. Driver earning appears in the ledger.
10. Administrator marks the payout paid.
11. Both participants submit ratings.

The full test matrix is in [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md).

# GitHub setup

Create a **private** personal repository only after local verification passes.

```powershell
Set-Location "C:\Projects\HireDriver"

git init
git branch -M main

git check-ignore .env.local
git check-ignore node_modules
git check-ignore .next

git add .
git status --short
git commit -m "HireDriver V1 closed beta"

git remote add origin https://github.com/YOUR_USERNAME/hiredriver.git
git push -u origin main
```

Before committing, confirm that `.env.local`, `node_modules`, `.next` and any real identity documents are absent.

# Netlify deployment

Do not deploy with `PAYMENT_MODE=demo`. Use `manual_upi` for the invited pilot.

1. Import the private GitHub repository into Netlify.
2. Netlify reads `netlify.toml` and runs `npm run build` on Node.js 22.
3. Add all environment variables from `.env.local`, changing:

```dotenv
NEXT_PUBLIC_APP_URL=https://YOUR_SITE.netlify.app
PAYMENT_MODE=manual_upi
ALLOW_PRODUCTION_DEMO_PAYMENTS=false
```

4. Use a real receiving UPI ID and real support contact.
5. Deploy.
6. Update Supabase authentication URLs:

```text
Site URL: https://YOUR_SITE.netlify.app
Redirect URLs:
  http://localhost:3000/auth/callback
  https://YOUR_SITE.netlify.app/auth/callback
```

7. Redeploy after changing `NEXT_PUBLIC_APP_URL`.
8. Check `https://YOUR_SITE.netlify.app/api/health`.
9. Perform a complete deployed owner/driver/admin test before inviting anyone.

Detailed instructions are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

# Mobile installation

No separate Android/iOS codebase is required for V1.

**Android / Chrome**

```text
Open production URL → browser menu → Install app / Add to Home screen
```

**iPhone / Safari**

```text
Open production URL → Share → Add to Home Screen
```

Browser geolocation requires HTTPS in production and explicit user permission. Location updates occur only while the driver's active-trip page remains open; V1 does not provide native background GPS.

# Security model

- Browser clients can read only records allowed by Row-Level Security.
- Browser clients cannot insert/update/delete application tables directly.
- All mutations pass through authenticated Next.js route handlers.
- Transaction-critical operations are PostgreSQL functions executable only by the Supabase service role.
- Driver documents and incident evidence are stored in private buckets.
- Signed file URLs expire quickly.
- Start/end OTPs are stored separately from trip records.
- Availability and active-trip uniqueness are constrained in the database.
- Driver verification edits return the account to pending review.
- Administrator actions are written to an audit log.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and [`SECURITY.md`](SECURITY.md).

# Deliberate V1 limitations

- Closed, invite-only pilot; no unrestricted public driver registration
- Zone matching rather than routing-distance computation
- Owner chooses local or extended tier; no maps/directions API
- No scheduled bookings
- No cash
- No automatic UPI verification or payment gateway settlement
- No automated refunds or bank payouts
- No native background location
- No chat, masked telephony or push notification provider
- No formal government licence API integration
- No automated identity/background screening
- No in-app destination changes
- Manual incident investigation
- No platform-provided insurance policy in this codebase

These constraints keep the first release free and testable while preserving the essential correctness and safety controls.

# Documentation

- [Software requirements and all 30 decisions](docs/SRD.md)
- [Architecture and data flows](docs/ARCHITECTURE.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Functional and failure test plan](docs/TEST_PLAN.md)
- [Launch checklist](docs/LAUNCH_CHECKLIST.md)
- [Operations runbook](docs/OPERATIONS_RUNBOOK.md)
- [Safety and legal launch gate](docs/SAFETY_AND_LEGAL_GATE.md)
- [Privacy and retention](docs/PRIVACY_AND_RETENTION.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Validation report](docs/VALIDATION_REPORT.md)

# Emergency notice

HireDriver is not an emergency-response service. In India, users should call **112** for an immediate police, fire, health or other emergency. The application provides a shortcut, but cannot dispatch emergency services.
