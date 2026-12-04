# HireDriver V1 — Privacy and Retention Baseline

This is an engineering baseline for the closed beta. It must be reviewed against applicable Indian law and the final operating model before public launch.

## 1. Data collected

### Account data

- Supabase user ID
- Email
- Full name
- Phone
- Role and approval status
- Account timestamps

### Driver verification

- Date of birth
- Driving-licence number and expiry
- Declared experience
- Manual/automatic/EV capabilities
- Profile photograph
- Licence document
- Identity document
- Emergency-contact name/phone
- Payout UPI ID
- Verification notes and approver/timestamp

### Owner vehicle/request

- Registration number
- Make/model
- Transmission/fuel type/seats
- Insurance and PUC validity dates
- Pickup and destination addresses/zones
- Optional pickup coordinates
- Passenger count and notes
- Presence/document declarations

### Trip/payment/operations

- Trip state and timestamps
- Driver assignment
- Fare split/cancellation/refund fields
- UPI transaction reference
- Driver ledger/payout status
- Start/end OTP records and failed-attempt state
- Foreground location snapshots
- Ratings/tags
- Admin action records

### Incidents

- Category and description
- Emergency-service indicator
- Police/insurer references
- Uploaded images/PDFs
- Resolution notes and timestamps

## 2. Purpose limitation

Use data only for:

- Account authentication and role enforcement
- Driver verification/approval
- Matching and completing requested trips
- Payment/refund/payout reconciliation
- Safety, incident and dispute handling
- Fraud/ban-evasion prevention
- Service reliability and lawful operational reporting

Do not reuse identity documents or location history for unrelated advertising, public profiles or model training without a new lawful basis and clear consent.

## 3. Access

### Owner

Can access own profile/trips, assigned driver operational details, OTPs and latest active-trip location.

### Driver

Can access own profile/documents/earnings, masked available requests and full assigned-trip details. Driver does not receive owner OTP values from the API.

### Administrator

Can access records needed for approval, payment, incident and support operations. Administrative access should be limited to named staff.

### Trusted share recipient

A possession-based share link shows limited trip status/location while the trip is active. It excludes phone numbers, OTPs, notes, full registration and private files. After a terminal state, exact addresses, pickup coordinates and latest location are removed from the shared view and replaced with zone-level labels. The owner must share the link only with trusted recipients.

## 4. Storage and transmission

- HTTPS is required in production.
- Supabase Postgres stores structured records.
- Private Supabase buckets store driver and incident files.
- Short signed URLs provide temporary authorized viewing.
- `.env.local` and server secrets stay outside source control.
- Do not copy documents into GitHub issues, spreadsheets or general chat systems.

## 5. Retention baseline

Suggested closed-beta baseline, subject to legal review:

| Data | Baseline |
|---|---|
| Account/profile | While active, then controlled deletion/anonymization subject to obligations |
| Driver verification | While approved/required plus legal/claims retention period |
| Trip/payment/ledger | Accounting/legal retention period determined by adviser |
| Normal location snapshots | 180 days, then delete when no incident/legal hold |
| Incident-linked records/evidence | Until case and applicable legal/insurance hold expire |
| OTP secret records | Delete/anonymize after operational/dispute need expires |
| Admin audit | Retain for security/accountability period |
| Test accounts/documents | Delete before real pilot unless intentionally retained |

`supabase/maintenance.sql` contains a preview-first query for old non-incident location rows. The delete is commented out intentionally.

## 6. User rights process

Before public launch, define a support process for:

- Access to personal data
- Correction
- Deletion/account closure
- Consent withdrawal where applicable
- Complaint/grievance
- Incident/legal-hold exceptions
- Identity verification before fulfilling a request

Do not delete records subject to a legitimate active incident, accounting requirement or legal preservation duty without advice.

## 7. Data minimization improvements after V1

- Replace manually stored identity fields with a vetted verification provider/token where appropriate.
- Add configurable retention jobs rather than ad-hoc SQL.
- Rotate share tokens on demand and allow owner revocation.
- Encrypt selected highly sensitive fields at application level if risk review requires it.
- Add admin least-privilege roles rather than one broad administrator role.
- Add access logs for every private document view.
- Remove OTP secret rows after the approved retention window.

## 8. Breach response baseline

1. Stop or restrict affected functionality.
2. Rotate exposed API keys/tokens.
3. Preserve logs without spreading sensitive content.
4. Identify affected users/data/time range.
5. Notify the designated privacy/security/legal contact.
6. Follow applicable notification obligations and timelines.
7. Patch, verify and document corrective action.
8. Do not hide or delete evidence of the incident.
