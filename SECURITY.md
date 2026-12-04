# Security Policy

## Supported release

The V1 closed-beta branch is the only supported release. It is not certified for a public mobility marketplace.

## Reporting a vulnerability

Do not open a public GitHub issue containing a vulnerability, credential, identity document or trip record. Contact the repository owner through a private channel and include:

- Affected route/file
- Reproduction steps
- Expected and actual behavior
- Impact
- Suggested mitigation, if known

Do not access accounts, documents or trips that you do not own during testing.

## Secret handling

Never commit:

- `.env.local`
- `SUPABASE_SERVICE_ROLE_KEY`
- Database passwords or connection strings
- Real identity/licence files
- Netlify tokens
- UPI or banking screenshots

Rotate a secret immediately if it appears in Git history, chat, screenshots or an untrusted computer.

## Security controls in this repository

- Supabase session validation on server actions
- Authoritative role and approval state loaded server-side
- Browser table writes revoked
- Row-Level Security for browser reads
- Server-only service key
- Transaction functions restricted to service role
- Private storage buckets and user prefixes
- Signed download URLs
- Input validation with Zod and PostgreSQL constraints
- Atomic trip acceptance
- Active-trip unique indexes
- OTP attempt lockout
- Administrator action log
- Driver re-verification after document edits

## Operational requirements

- Keep GitHub repository private for the pilot.
- Require MFA on GitHub, Supabase and Netlify.
- Use a unique secret key for production and rotate it after staff changes.
- Review Supabase Auth users and storage periodically.
- Do not approve a driver from images alone without the agreed manual verification process.
- Remove test accounts and documents before a real pilot.
- Run `npm audit` and dependency updates on a regular schedule, but review breaking changes rather than applying them blindly.
