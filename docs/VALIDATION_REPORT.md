# HireDriver V1 — Validation Report

**Release:** 1.0 closed beta  
**Validation date:** 4 December 2026  
**Artifact:** clean source repository for personal GitHub and Netlify deployment

## 1. Scope reviewed

The review covered the owner, driver and administrator flows; database schema and transaction functions; Row-Level Security; private file storage; payment/refund/payout states; matching and active-trip constraints; OTP controls; location/share privacy; incident handling; PWA assets; setup/deployment documentation; and accidental-secret exposure.

At the time of packaging the repository contains:

- 24 Next.js API route handlers
- 18 application pages
- 24 reusable React components
- 84 TypeScript/TSX files
- A 1,126-line initial PostgreSQL migration
- Six seeded Hyderabad-West pilot zones
- Setup, architecture, requirements, test, safety, privacy, deployment and operations documents

## 2. Checks completed in the build workspace

### Passed

1. **Static repository audit** — `node scripts/static-audit.mjs`
   - Required files present
   - PWA manifest parses and declares standalone display
   - Local `@/` imports resolve
   - Critical database tables/functions/security markers exist
   - SQL `$$` function delimiters are balanced
   - No embedded `sb_secret_...` value detected
   - No secret-looking environment variable uses a `NEXT_PUBLIC_` name

2. **Independent TypeScript source check**
   - All `.ts` and `.tsx` files were parsed and checked under strict TypeScript settings using temporary local declarations for unavailable external packages.
   - No project-source TypeScript error was reported.

3. **Environment validator — demo mode**
   - Valid project-root Supabase URL accepted.
   - Required support contact, public key and server key shapes accepted.

4. **Environment validator — manual UPI mode**
   - Valid receiving UPI ID and payee configuration accepted.

5. **Environment validator — negative case**
   - A Supabase URL containing `/rest/v1` was rejected with exit code 1.

6. **Security and product review**
   - Browser writes to application tables are revoked.
   - All application mutations use authenticated server routes.
   - Critical trip transitions use service-role-only PostgreSQL functions.
   - One active trip per driver and one active request per owner are database-enforced.
   - First-driver acceptance is row-locked and compatibility-checked.
   - Driver document edits return the account to pending verification and offline state.
   - Exact request details are hidden before acceptance.
   - Terminal public-share views remove exact addresses, coordinates and latest location.
   - Superseded private driver documents are removed after a successful replacement.
   - Driver age, licence expiry, vehicle insurance and non-EV PUC rules are enforced in server/database flows.
   - OTP attempt counters and ten-minute lockouts are database-managed.
   - Safety/dispute financial outcomes are explicitly manual and must be recorded in the resolution note.

7. **PWA asset inspection**
   - 192×192 and 512×512 PNG icons are present.
   - Apple touch icon and SVG icon are present.
   - Web app manifest is valid JSON.

8. **Clean-artifact review**
   - No `.env.local`
   - No `.git` history
   - No `node_modules`
   - No `.next` build output
   - No user identity documents or incident evidence
   - No real Supabase, UPI or support credentials

## 3. Check not executable in this workspace

The workspace could not complete access to the npm registry; `npm install` timed out. Therefore the following dependency-backed commands were **not** honestly completed here:

```text
npm install
npm run typecheck       (with the real installed package declarations)
npm run lint
npm run build
```

This is an environment/network limitation, not a recorded successful build. The production release gate on the personal laptop is:

```powershell
npm.cmd install
npm.cmd run verify
```

`npm.cmd run verify` must pass before the repository is pushed for deployment. It executes environment validation, static audit, real TypeScript checking, ESLint and an optimized Next.js production build.

## 4. Database and live-service checks still required

Source validation cannot substitute for a real Supabase project. Complete these before any pilot user is invited:

1. Run `001_initial.sql`, `seed.sql` and `smoke_test.sql` in order on a fresh personal Supabase project.
2. Confirm the smoke test reports `HireDriver database smoke test passed` and six active zones.
3. Confirm `/api/health` reports `database: reachable` locally and after deployment.
4. Complete every Priority 0 and Priority 1 case in `docs/TEST_PLAN.md`.
5. Run a three-account owner/driver/admin dress rehearsal.
6. Run one deployed two-phone trip simulation without driving a public passenger.
7. Verify real manual-UPI receipt, refund and payout reconciliation using the approved pilot process.

## 5. Operational/legal boundary

Passing the technical checks does not authorize a public mobility business. Real public operations remain blocked until the safety/legal launch gate is signed, the Telangana operating classification is confirmed in writing, appropriate platform/driver/vehicle insurance is arranged, formal driver verification is in place, and reviewed terms/privacy/support processes are published.

## 6. Release verdict

**Source-package verdict:** suitable for personal-laptop installation, dependency-backed verification, Supabase setup and a controlled simulation/closed-beta preparation workflow.

**Public-production verdict:** not approved by this report. The legal, insurance, verification and live operational gates remain mandatory.
