# HireDriver V1 — Troubleshooting

## 1. `npm` is blocked by PowerShell execution policy

Symptom:

```text
npm.ps1 cannot be loaded because running scripts is disabled
```

Use the Windows command wrapper:

```powershell
npm.cmd --version
npm.cmd install
npm.cmd run dev
```

No execution-policy change is required.

## 2. `package.json` not found

You are in the wrong or nested folder.

```powershell
Get-Location
Get-ChildItem
Test-Path .\package.json
```

Correct:

```text
C:\Projects\HireDriver\package.json
```

Incorrect:

```text
C:\Projects\HireDriver\HireDriver-V1\package.json
```

Move/extract the inner contents or change into the correct root.

## 3. Environment validation says Supabase URL contains a path

Incorrect:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://abc.supabase.co/rest/v1
```

Correct:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://abc.supabase.co
```

Restart Next.js after editing public environment values.

## 4. `/api/health` says database unavailable

Check server terminal logs and confirm:

- Project URL is root-only
- Publishable and secret keys belong to the same project
- Secret has not been deleted/rotated
- Supabase project is healthy/not paused
- Personal VPN/antivirus/proxy is not breaking TLS

Test the URL from Node:

```powershell
node -e "fetch(process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://YOUR_PROJECT.supabase.co').then(r=>console.log(r.status)).catch(console.error)"
```

Do not set `NODE_TLS_REJECT_UNAUTHORIZED=0`.

## 5. Signup returns `Database error saving new user`

The auth trigger/schema is missing or invalid.

1. Run `supabase/smoke_test.sql`.
2. Check Supabase Database Logs for `handle_new_user`.
3. Confirm the initial migration ran on this same project.
4. Do not blindly rerun a successful initial migration.

On a fresh disposable project with a partially failed first migration, recreate the project and run the full migration once.

## 6. Signup works but login redirects back to login

Confirm:

- `/api/health` is healthy
- Site/redirect URL is correct
- Browser cookies are permitted
- Email is confirmed when confirmation is enabled
- User has a `public.profiles` row

Check Supabase:

```text
Authentication → Users
Table Editor → profiles
```

Clear local site data or use an Incognito window after correcting configuration.

## 7. Email never arrives

Supabase's default sender is for limited testing. Configure custom SMTP and then:

- Verify sender/domain
- Confirm Auth email provider is enabled
- Confirm Site URL and redirect allowlist
- Check spam and provider logs
- Test with another address

## 8. Driver stays pending

Expected until administrator approval.

Before approval, confirm driver submitted:

- Age 21+
- At least two years' experience
- Valid future licence expiry
- Profile image
- Licence image/PDF
- Identity image/PDF
- Transmission capability
- Emergency contact
- Payout UPI

Saving verification again resets a previously approved driver to pending.

## 9. Driver cannot go online

Possible reasons:

- Not approved
- Suspended/rejected
- Verification incomplete
- Licence expired
- No transmission selected
- No active zone selected
- Already assigned to an active trip

Read the API error displayed by the driver dashboard and check admin profile.

## 10. Driver cannot see an available request

Check:

- Payment is `paid`, not `submitted`
- Trip status is `searching`
- Driver is approved and online
- Driver zone equals pickup zone
- Manual/automatic capability matches
- EV capability matches
- Another driver has not accepted

Exact addresses are intentionally hidden before acceptance.

## 11. Demo payment fails

Demo works locally when `PAYMENT_MODE=demo`.

In production it is intentionally blocked unless `ALLOW_PRODUCTION_DEMO_PAYMENTS=true`; do not enable that for a real pilot. Use `manual_upi`.

## 12. Manual UPI trip never becomes searchable

UTR submission only moves it to payment review. An admin must verify actual receipt and approve it.

If the admin queue is empty:

- Refresh/relogin
- Confirm trip/payment status in Supabase
- Check server logs
- Confirm admin role

## 13. OTP says incorrect/locked

- Ensure owner is reading the correct start/end OTP from the current trip.
- Start OTP works only after `vehicle_check`.
- End OTP works only during `trip_in_progress`.
- Five wrong attempts cause ten-minute lock.
- Do not edit OTP rows manually during a real trip except under a documented emergency process.

## 14. Location does not update

V1 location is foreground web geolocation.

Check:

- HTTPS production URL (localhost is allowed for development)
- Browser location permission
- Driver is assigned and trip is active
- Active-trip page remains open
- Battery/data saver is not suspending browser
- GPS accuracy/availability

V1 cannot guarantee native background tracking.

## 15. Share link shows no exact phone/OTP

This is intentional. The public trusted-share view is privacy-minimized.

## 16. Upload fails

Supported types:

- JPEG
- PNG
- WebP
- PDF

Maximum size: 5 MB per file.

Also confirm storage buckets/policies exist through the smoke test.

## 17. `npm install` network/DNS failure

Try from a stable personal network:

```powershell
npm.cmd cache verify
npm.cmd install
```

Check:

```powershell
npm.cmd config get registry
Resolve-DnsName registry.npmjs.org
```

Expected registry:

```text
https://registry.npmjs.org/
```

Avoid disabling TLS validation. If a corporate-managed network injects certificates, move development to the personal device/network rather than bypassing security.

## 18. Netlify build fails

Review build log and confirm:

- Private GitHub repo connected
- Node version 22 from `netlify.toml`
- All required environment variables exist for build and functions
- No secret has a typo/newline
- `npm.cmd run build` succeeds locally
- `package-lock.json` is committed

After changing `NEXT_PUBLIC_` values, trigger a new deployment.

## 19. Production auth redirects to localhost

Update both:

- Netlify `NEXT_PUBLIC_APP_URL`
- Supabase Site URL and redirect allowlist

Redeploy after environment change.

## 20. Supabase says Free project limit reached

Free accounts currently allow two active projects. Pause/delete an unused project or use a paid plan. Verify no important data is needed before deletion.

## 21. SQL says type/table/function already exists

The initial migration already ran or partially ran. Do not keep rerunning it.

- If smoke test passes, continue.
- If a fresh disposable project is inconsistent, recreate it and run migration once.
- If the project contains real data, create a deliberate incremental migration; do not drop blindly.
