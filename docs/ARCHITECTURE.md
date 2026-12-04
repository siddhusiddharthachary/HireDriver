# HireDriver V1 Architecture

## 1. High-level design

```text
┌───────────────────────────────────────────────────────────┐
│ Responsive PWA                                            │
│ Owner UI      Driver UI      Admin UI      Share page     │
└───────────────────────┬───────────────────────────────────┘
                        │ HTTPS + Supabase auth cookies
                        ▼
┌───────────────────────────────────────────────────────────┐
│ Next.js App Router on Netlify                             │
│ Server Components + authenticated Route Handlers          │
│ Validation, authorization, signed URLs, response masking  │
└───────────────────────┬───────────────────────────────────┘
                        │ server-only sb_secret key
                        ▼
┌───────────────────────────────────────────────────────────┐
│ Supabase                                                  │
│ Auth │ Postgres │ RLS │ transaction functions │ Storage   │
└───────────────────────────────────────────────────────────┘
```

No separate custom backend service is required for V1. Next.js route handlers are the application service layer; PostgreSQL functions own race-sensitive state transitions.

## 2. Trust boundaries

### Browser

Trusted only for presentation and user input. It receives the public Supabase key but never the server secret. Browser clients have read-only application-table permissions constrained by RLS.

### Next.js server

Authenticates the Supabase session, loads the user's authoritative profile, validates request payloads and uses the server secret. It is the only layer allowed to invoke privileged mutation functions.

### PostgreSQL

Final authority for:

- One active owner request
- One active driver trip
- Driver eligibility and compatibility
- Atomic request acceptance
- Valid state transitions
- Fare split and compensation
- OTP attempt/lock state
- Ledger idempotency

## 3. Principal data model

```text
auth.users 1──1 profiles 1──0..1 driver_profiles
                    │
                    ├──1..* vehicles
                    │
                    ├──1..* trips (owner)
                    └──0..* trips (driver)

pilot_zones 1──* trips (pickup/drop)
trips 1──1 trip_secrets
trips 1──1 payments
trips 1──* trip_locations
trips 1──* incidents
trips 1──* ratings
trips 1──* driver_ledger
```

## 4. Request creation flow

```text
Owner form
  │ Zod validation
  ▼
POST /api/trips
  │ authenticated owner + random start/end OTPs
  ▼
RPC create_trip(...)
  ├─ verifies account/zone/documents/seat capacity
  ├─ validates insurance/PUC dates
  ├─ rejects a second active request
  ├─ upserts vehicle
  ├─ computes fare in India time
  ├─ inserts trip
  └─ inserts OTPs in separate trip_secrets table
```

## 5. Payment activation

### Demo (local only)

```text
Owner → /api/payments/demo-confirm
      → production guard
      → activate_paid_trip(...)
      → searching
```

### Manual UPI (closed pilot)

```text
Owner pays externally
  → submits UTR
  → payment_review
  → Admin verifies bank receipt
  → activate_paid_trip(...)
  → searching
```

The application never marks a manual UPI request paid merely from a screenshot or client claim.

## 6. Matching and race control

```text
Driver selects zone + goes online
  → server/RPC validates approved verification
  → receives masked compatible searching requests
  → clicks Accept
  → accept_trip uses row lock and rechecks status/zone/capability
  → first transaction wins
  → request gets driver_id and driver_assigned
  → driver goes offline
```

A partial unique index prevents multiple active trips for one driver, and another prevents an owner from creating parallel active requests.

## 7. Trip control

```text
driver_assigned
    │ driver action
    ▼
driver_en_route
    │
    ▼
driver_arrived
    │ joint vehicle check
    ▼
vehicle_check
    │ owner start OTP
    ▼
trip_in_progress
    │ owner end OTP
    ▼
completed → driver ledger pending entry
```

Each OTP permits four ordinary failures; the fifth failure locks attempts for ten minutes. OTPs are returned only to the owner/admin detail view.

## 8. Location flow

```text
Driver browser geolocation
  → throttled POST /api/trips/{id}/location
  → server confirms assigned driver + active status
  → trip_locations append-only row
  → trip_latest_locations view
  → owner/driver/share page receives latest snapshot
```

V1 is foreground-only. A PWA cannot be assumed to retain background GPS when the OS suspends the browser.

## 9. Private files

### Driver documents

```text
driver-documents/{driverUserId}/{generatedFileName}
```

### Incident evidence

```text
incident-evidence/{reporterUserId}/{generatedFileName}
```

Buckets are private. RLS restricts direct browser storage access to the user's own prefix. Server-generated signed URLs are short-lived and only returned to authorized viewers.

## 10. Read visibility

- Available driver feed: zone/fare/vehicle compatibility, masked registration, first owner name; no exact addresses or phone.
- Assigned participants: full operational trip details and participant phones.
- Trusted public share: status, zone/address route and latest position, but masked registration and no phone/notes/OTP.
- Admin: full operational records, documents and incidents.

## 11. Failure behavior

| Failure | Behavior |
|---|---|
| Second driver accepts same request | Database function rejects as unavailable |
| Driver already active | Database constraint/function rejects |
| Owner creates second active request | Database function/index rejects |
| Wrong OTP | Attempts increment; fifth locks for ten minutes |
| Driver releases before start | Trip returns to searching; driver strike + offline |
| Unsafe vehicle after arrival | Terminal state; compensation/refund queue |
| Owner cancellation after free window | ₹99 fee, driver compensation, refund queue |
| Payment submitted but not verified | Request remains hidden from drivers |
| Storage URL leaked | Signed link expires; bucket itself stays private |
| Client bypass attempt | No browser write grants; server authorization required |

## 12. Deployment topology

```text
GitHub private repository
        │ push
        ▼
Netlify build (Node 22, npm run build)
        │
        ├─ CDN assets/PWA
        └─ serverless Next.js functions
                    │
                    ▼
             Supabase India region
```

Environment secrets are configured separately in Netlify and never committed.
