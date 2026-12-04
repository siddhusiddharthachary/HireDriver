# HireDriver V1 — Setup and Deployment Guide

This guide assumes a personal Windows laptop, personal GitHub/Supabase/Netlify accounts and no company device or network.

## 1. Local prerequisites

Install:

- Node.js 22 LTS (minimum supported by the project: 20.9)
- Git for Windows
- Visual Studio Code

Verify:

```powershell
node --version
npm.cmd --version
git --version
```

Create a local folder:

```powershell
New-Item -ItemType Directory -Path "C:\Projects" -Force
```

Extract the archive into:

```text
C:\Projects\HireDriver
```

Verify:

```powershell
Set-Location "C:\Projects\HireDriver"
Test-Path .\package.json
Test-Path .\src
Test-Path .\supabase
```

All three should be `True`.

## 2. Install dependencies

```powershell
npm.cmd install
```

Expected results:

- `node_modules` created
- `package-lock.json` created or updated
- No fatal npm error

Check declared top-level packages:

```powershell
npm.cmd list next react react-dom @supabase/supabase-js @supabase/ssr zod --depth=0
```

## 3. Create Supabase project

Use a personal account and select the closest available India region.

Suggested values:

```text
Organization: HireDriver
Project:      hiredriver-v1
Plan:         Free
Region:       Mumbai / closest India region
```

Save the generated database password in a password manager. The application itself uses API keys, not this database password.

### Free-project limit

Supabase Free currently allows two active Free projects across organizations where you are an owner or administrator. If Wait4You already uses one and an obsolete project uses the other, pause/delete the obsolete project before creating HireDriver.

## 4. Apply database

Open **SQL Editor → New query**.

### 4.1 Initial migration

Open locally:

```text
supabase/migrations/001_initial.sql
```

Copy the entire file, paste, and run once. Expected result:

```text
Success. No rows returned
```

The migration creates:

- Enums and application tables
- Auth profile trigger
- Zones, profiles, driver records and vehicles
- Trips, OTP secrets, payments and ledger
- Location, incidents, ratings and audit log
- Atomic transaction functions
- RLS/read policies
- Private storage buckets/policies
- Indexes and active-trip constraints

Do not rerun it after success. If it fails halfway on a new disposable project, the fastest reliable recovery is to delete/recreate the project and run the corrected full migration once.

### 4.2 Seed pilot zones

Run:

```text
supabase/seed.sql
```

Expected six active zones.

### 4.3 Smoke test

Run:

```text
supabase/smoke_test.sql
```

Required result:

```text
HireDriver database smoke test passed
active_zones: 6
```

Do not continue if the smoke test throws an exception.

## 5. Configure Supabase Auth

### Local URL

Open:

```text
Authentication → URL Configuration
```

Set:

```text
Site URL: http://localhost:3000
Additional redirect URL: http://localhost:3000/auth/callback
```

### Email provider

For local testing only:

```text
Authentication → Sign In / Providers → Email
Email provider: enabled
Allow new users to sign up: enabled
Confirm email: disabled
```

Before a real invite-only pilot:

1. Configure a custom SMTP provider.
2. Test confirmation and password reset with a non-admin account.
3. Enable Confirm email.
4. Keep a support path for users who cannot receive mail.

Supabase's default SMTP is not suitable for normal production user delivery.

## 6. API keys and environment

Open Supabase project API settings or **Connect → API Keys**.

Copy:

- Project URL
- Publishable key (`sb_publishable_...`)
- Secret key (`sb_secret_...`)

Never share the secret key.

Create `.env.local`:

```powershell
Copy-Item .\.env.example .\.env.local
code .\.env.local
```

Local testing configuration:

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

The Supabase URL must have no API suffix.

Validate:

```powershell
npm.cmd run env:check
```

## 7. Verify local build

Run:

```powershell
npm.cmd run verify
```

You may alternatively run `.\scripts\verify.ps1` when local PowerShell scripts are allowed. The command executes:

1. Environment validation
2. Static security/structure audit
3. TypeScript check
4. ESLint
5. Next.js production build

Then start the production build locally:

```powershell
npm.cmd run start
```

Open:

```text
http://localhost:3000
http://localhost:3000/api/health
```

Stop with `Ctrl+C`.

For development:

```powershell
npm.cmd run dev
```

## 8. Bootstrap administrator

1. Register through `/signup` as an owner.
2. Open `supabase/make_admin.sql`.
3. Replace both email placeholders.
4. Run in SQL Editor.
5. Verify `role = admin` and `approval_status = approved`.
6. Sign out and sign back in.

Never expose an in-app self-promotion action.

## 9. Local functional test

Use three browser profiles and complete the mandatory test path from `docs/TEST_PLAN.md`.

Use test documents, not genuine identity documents, until the environment and operator process are ready. Delete all test files/users before a real pilot.

## 10. Create private GitHub repository

From project root:

```powershell
git init
git branch -M main

git check-ignore .env.local
git check-ignore node_modules
git check-ignore .next
```

Each command should print the ignored path.

Stage and inspect:

```powershell
git add .
git status --short
```

Confirm absent:

```text
.env.local
node_modules/
.next/
real identity documents
```

Commit:

```powershell
git config user.name "Sai Siddhu Ragipani"
git config user.email "YOUR_PERSONAL_GITHUB_EMAIL"
git commit -m "HireDriver V1 closed beta"
```

Create an empty **private** GitHub repository named `hiredriver`, then:

```powershell
git remote add origin https://github.com/YOUR_USERNAME/hiredriver.git
git push -u origin main
```

Enable MFA and secret scanning where available.

## 11. Netlify deployment

### 11.1 Import

In Netlify:

```text
Add new project → Import an existing project → GitHub → hiredriver
```

The included `netlify.toml` configures:

```toml
[build]
  command = "npm run build"

[build.environment]
  NODE_VERSION = "22"
```

Do not configure a static export; the application uses server route handlers.

### 11.2 Environment variables

Add:

```dotenv
NEXT_PUBLIC_APP_URL=https://TEMPORARY_OR_FINAL_SITE.netlify.app
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_REAL_KEY
SUPABASE_SERVICE_ROLE_KEY=sb_secret_REPLACE_ME

PAYMENT_MODE=manual_upi
ALLOW_PRODUCTION_DEMO_PAYMENTS=false
MANUAL_UPI_ID=YOUR_REAL_RECEIVING_UPI
MANUAL_UPI_PAYEE_NAME=HireDriver

NEXT_PUBLIC_SUPPORT_PHONE=+91YOUR_REAL_SUPPORT_NUMBER
NEXT_PUBLIC_SUPPORT_EMAIL=YOUR_REAL_SUPPORT_EMAIL
```

The secret key must not have a `NEXT_PUBLIC_` prefix.

Deploy, choose the final Netlify site name, update `NEXT_PUBLIC_APP_URL` to the exact final URL, and redeploy.

### 11.3 Supabase production callback

Update Supabase:

```text
Site URL: https://YOUR_FINAL_SITE.netlify.app
Redirect URLs:
  http://localhost:3000/auth/callback
  https://YOUR_FINAL_SITE.netlify.app/auth/callback
```

Save.

### 11.4 Production checks

Open:

```text
https://YOUR_FINAL_SITE.netlify.app/api/health
```

Then test:

- New owner signup/confirmation
- New driver signup/confirmation
- Driver document upload and admin approval
- Manual UPI submission and independent approval
- Matching on two phones
- OTP start/end
- Share link in a third browser
- Location permission and latest position
- Incident evidence upload
- Rating and payout ledger
- Logout/password reset

## 12. PWA installation

### Android

```text
Chrome → open HTTPS site → menu → Install app / Add to Home screen
```

### iPhone

```text
Safari → open HTTPS site → Share → Add to Home Screen
```

The PWA is not a Play Store/App Store binary. Foreground geolocation requires browser permission and an open active-trip page.

## 13. Production-mode rule

Do not set:

```dotenv
PAYMENT_MODE=demo
ALLOW_PRODUCTION_DEMO_PAYMENTS=true
```

for a real pilot. That would allow unpaid requests to become searchable.

## 14. Backup and rollback

Before pilot day:

- Export the final SQL schema or retain the exact migration commit.
- Record Netlify deployment ID and Git commit SHA.
- Keep old Netlify deploy available for rollback.
- Export an owner/driver contact list through a controlled operator process.
- Document the manual payment and payout reconciliation sheet.

If a production defect affects safety, payment or authorization, stop accepting new requests, take drivers offline, resolve active trips manually, and roll back the deployment.
