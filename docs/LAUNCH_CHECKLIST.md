# HireDriver V1 — Launch Checklist

Do not invite real owners or drivers until every applicable item is complete.

## A. Personal ownership and accounts

```text
[ ] Development is performed only on a personal device and personal network.
[ ] GitHub, Supabase, Netlify, email and domain accounts are personal/business-owned.
[ ] MFA is enabled on GitHub, Supabase and Netlify.
[ ] No employer source code, data, credentials, branding or confidential information is present.
[ ] Repository is private.
```

## B. Build and database

```text
[ ] npm.cmd install completed.
[ ] package-lock.json was generated and committed.
[ ] 001_initial.sql ran once on a fresh Supabase project.
[ ] seed.sql ran and six zones exist.
[ ] smoke_test.sql reports success.
[ ] npm.cmd run env:check passes.
[ ] npm.cmd run static:audit passes.
[ ] npm.cmd run typecheck passes.
[ ] npm.cmd run lint passes.
[ ] npm.cmd run build passes.
[ ] /api/health reports database reachable locally and in production.
```

## C. Secrets and security

```text
[ ] .env.local is ignored and absent from GitHub.
[ ] Supabase secret key exists only in local secret storage and Netlify environment variables.
[ ] No secret is prefixed NEXT_PUBLIC_.
[ ] Production uses a separate/rotated secret if a development key was exposed.
[ ] Supabase storage buckets are private.
[ ] Direct browser writes to application tables fail.
[ ] Driver documents are accessible only to their owner/admin through short signed URLs.
[ ] Test users cannot access another user's trip or evidence.
[ ] Administrator account was created through controlled bootstrap SQL.
```

## D. Authentication

```text
[ ] Custom SMTP is configured.
[ ] Email confirmation is enabled for the real pilot.
[ ] Confirmation and password reset were tested using a non-admin email.
[ ] Site URL and local/production callback URLs are correct.
[ ] Support has a process for email-delivery failures.
```

## E. Payments and reconciliation

```text
[ ] Production PAYMENT_MODE is manual_upi.
[ ] ALLOW_PRODUCTION_DEMO_PAYMENTS is false.
[ ] Receiving UPI belongs to the pilot operator and can be reconciled.
[ ] Admin independently checks the bank/merchant record before approval.
[ ] No payment is approved only from a screenshot.
[ ] Refund method, SLA and operator are documented.
[ ] Driver payout method, cutoff and reconciliation sheet are ready.
[ ] One payment, cancellation, refund and payout test passed.
```

## F. Driver operations

```text
[ ] Driver invitation list is approved.
[ ] Every driver is 21+ and has at least two years' experience.
[ ] Driving licence and identity verification process is documented.
[ ] Licence expiry and capabilities were checked.
[ ] Emergency contact and payout UPI were checked.
[ ] Formal background verification decision is documented.
[ ] Driver briefing covers customer safety, intoxication, harassment, accidents and evidence.
[ ] Driver understands the owner/authorised adult must stay in the car.
[ ] Driver understands the vehicle may not be taken alone.
[ ] Driver understands no cash collection is permitted.
```

## G. Owner and vehicle operations

```text
[ ] Owner pilot invitation and consent process is ready.
[ ] Owner declarations explain valid insurance/PUC and authority to use the car.
[ ] Owner understands one seat must remain for the driver.
[ ] Owner understands the fixed-tier limits and no destination change.
[ ] Owner understands the cancellation fee.
[ ] Owner understands location is foreground/browser-based.
[ ] Owner understands HireDriver is not an emergency service.
```

## H. Legal and insurance gate

```text
[ ] A qualified Telangana lawyer/transport specialist classified the exact operating model in writing.
[ ] Applicable Telangana aggregator/licensing/registration requirements were confirmed in writing.
[ ] Owner vehicle-policy implications of a hired driver were reviewed.
[ ] Platform, driver accident and liability insurance requirements were confirmed.
[ ] Reviewed Terms of Service are published.
[ ] Reviewed Privacy Notice and consent language are published.
[ ] Incident, police, insurer and evidence-preservation process is approved.
[ ] Data retention/deletion rules were reviewed.
[ ] GST, invoicing, accounting and worker-payment obligations were reviewed.
```

A failure in this section means the product may be tested with simulations/known internal participants only—not offered as a public commercial service.

## I. Safety/support readiness

```text
[ ] Real support phone and email are configured.
[ ] A named operator is available for every operating window.
[ ] 112 emergency shortcut was tested without placing a false call.
[ ] Incident severity matrix and escalation contacts exist.
[ ] Process for suspending accounts during an active investigation exists.
[ ] Active-trip dashboard is monitored during the pilot.
[ ] Operators know not to decide legal/insurance liability themselves.
[ ] Offline fallback contact process exists if the app is unavailable.
```

## J. End-to-end dress rehearsal

```text
[ ] Owner registration works on a physical phone.
[ ] Driver registration/document upload works on a physical phone.
[ ] Admin approval works.
[ ] Driver online/zone selection works.
[ ] Manual payment verification publishes the request.
[ ] Compatible matching works; incompatible matching is blocked.
[ ] Start and end OTPs work.
[ ] Share link hides sensitive data.
[ ] Foreground location updates work over mobile data.
[ ] Cancellation and unsafe-vehicle flows were tested.
[ ] Incident evidence remains private.
[ ] Ratings and payout ledger work.
[ ] Android PWA installation works.
[ ] iPhone Add to Home Screen works.
[ ] Test data was cleaned before launch.
```

## K. Pilot limits

```text
[ ] Pilot is invite-only.
[ ] Zones remain limited to the seeded Hyderabad-West areas.
[ ] Operating hours are published.
[ ] Driver and owner participant caps are enforced operationally.
[ ] No public advertisement promises guaranteed availability or emergency response.
[ ] The operator can stop new bookings immediately if needed.
```

## Final go/no-go

```text
Technical owner: __________________  Date: __________
Operations owner: _________________  Date: __________
Safety/legal approval: ____________  Date: __________
Decision: GO / NO-GO
Approved operating window: _________________________
Approved participant list/version: __________________
Git commit SHA: ____________________________________
Netlify deploy ID: __________________________________
```
