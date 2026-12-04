# HireDriver V1 — Test Plan

## 1. Test environments

### Local

- `PAYMENT_MODE=demo`
- Email confirmation temporarily disabled
- Test documents only
- Three browser profiles: owner, driver, admin

### Deployed closed beta

- `PAYMENT_MODE=manual_upi`
- Email confirmation enabled with custom SMTP
- HTTPS Netlify URL
- Two physical phones plus one admin browser
- Explicit location permission

## 2. Release gate

All Priority 0 and Priority 1 cases must pass before inviting a real user.

- **P0:** security, money, trip correctness or safety
- **P1:** primary user workflow
- **P2:** secondary usability/recovery

## 3. Environment and build

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| ENV-01 | P0 | `npm run env:check` with valid root URL | Passes |
| ENV-02 | P0 | Add `/rest/v1` to Supabase URL | Validator rejects |
| ENV-03 | P0 | Put secret in a `NEXT_PUBLIC_` variable | Validator rejects |
| BUILD-01 | P0 | `npm run static:audit` | All checks pass |
| BUILD-02 | P0 | `npm run typecheck` | No TypeScript errors |
| BUILD-03 | P0 | `npm run lint` | No lint errors |
| BUILD-04 | P0 | `npm run build` | Production build succeeds |
| HEALTH-01 | P0 | `/api/health` | Database reachable |

## 4. Authentication and authorization

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| AUTH-01 | P1 | Register owner | Approved owner profile created |
| AUTH-02 | P1 | Register driver | Pending driver profile created |
| AUTH-03 | P0 | Driver opens admin URL | Redirect/403 |
| AUTH-04 | P0 | Owner calls driver action API | 403 |
| AUTH-05 | P0 | Anonymous calls protected API | 401 |
| AUTH-06 | P0 | Browser attempts direct table insert | RLS/permission rejection |
| AUTH-07 | P1 | Password reset | Valid reset flow reaches app |
| AUTH-08 | P0 | Suspended account calls API | 403 with suspension reason |

## 5. Driver verification

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| DRV-01 | P1 | Upload all three supported document files | Paths saved in private bucket |
| DRV-02 | P0 | Upload file over 5 MB | Rejected |
| DRV-03 | P0 | Unsupported file type | Rejected |
| DRV-04 | P0 | Driver under age 21 | Rejected |
| DRV-05 | P0 | Experience under two years | Rejected |
| DRV-06 | P0 | Expired licence | Rejected |
| DRV-07 | P1 | Admin approves complete valid profile | Driver becomes approved |
| DRV-08 | P0 | Admin approves incomplete profile | Rejected by server checks |
| DRV-09 | P0 | Driver edits approved verification | Returns to pending/offline |
| DRV-10 | P0 | Other user opens document path | Access denied |
| DRV-11 | P1 | Approved driver selects zone/goes online | Feed enabled |
| DRV-12 | P0 | Pending driver goes online | Rejected |

## 6. Owner request

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| OWN-01 | P1 | Valid local request | ₹299 plus applicable night fee |
| OWN-02 | P1 | Valid extended request | ₹449 plus applicable night fee |
| OWN-03 | P0 | Non-EV without PUC | Rejected |
| OWN-04 | P1 | EV without PUC | Accepted if insurance valid |
| OWN-05 | P0 | Expired insurance | Rejected |
| OWN-06 | P0 | Expired non-EV PUC | Rejected |
| OWN-07 | P0 | Passenger count leaves no driver seat | Rejected |
| OWN-08 | P0 | Owner declines presence declaration | Cannot submit |
| OWN-09 | P0 | Create second active request | Rejected |
| OWN-10 | P1 | Use browser pickup location | Coordinate stored with permission |

## 7. Payment

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| PAY-01 | P1 | Local demo confirmation | Trip becomes searching |
| PAY-02 | P0 | Production demo without explicit override | Rejected |
| PAY-03 | P1 | Manual UPI UTR submission | `payment_review` / submitted |
| PAY-04 | P0 | Same UTR used twice | Rejected |
| PAY-05 | P0 | Driver sees submitted but unverified trip | Not visible |
| PAY-06 | P1 | Admin approves matching receipt | Trip becomes searching |
| PAY-07 | P1 | Admin rejects receipt | Payment/trip remains non-searchable with failure state |
| PAY-08 | P0 | Non-admin invokes payment approval | 403 |

## 8. Matching and compatibility

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| MATCH-01 | P1 | Online driver in pickup zone | Sees compatible request |
| MATCH-02 | P1 | Driver in another zone | Does not see request |
| MATCH-03 | P0 | Automatic-only driver and manual car | Request hidden/rejected |
| MATCH-04 | P0 | Non-EV driver and EV | Request hidden/rejected |
| MATCH-05 | P0 | Two drivers accept simultaneously | Exactly one succeeds |
| MATCH-06 | P0 | Driver with active trip accepts another | Rejected |
| MATCH-07 | P0 | Available feed detail | Exact address/phone/full registration hidden |
| MATCH-08 | P1 | Successful acceptance | Exact details shown; driver offline |

## 9. Trip progression and OTP

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| TRIP-01 | P1 | Assigned → en route | Valid transition |
| TRIP-02 | P1 | En route → arrived | Valid transition |
| TRIP-03 | P1 | Arrived → vehicle check | Valid transition |
| TRIP-04 | P0 | Skip required state | Rejected |
| OTP-01 | P1 | Correct start OTP | Trip in progress |
| OTP-02 | P0 | Wrong start OTP four times | Remaining attempts shown |
| OTP-03 | P0 | Fifth wrong start OTP | Locked ten minutes |
| OTP-04 | P1 | Correct end OTP | Completed |
| OTP-05 | P0 | Driver reads OTP from API | OTP unavailable to driver |
| LEDGER-01 | P0 | Complete trip | Exactly one pending trip earning entry |
| LEDGER-02 | P0 | Retry completion | No duplicate trip earning |
| STATUS-01 | P1 | Complete trip | Driver remains offline until deliberate reactivation |

## 10. Cancellation and refusal

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| CANCEL-01 | P1 | Cancel while searching after paid | Full refund queued |
| CANCEL-02 | P1 | Cancel within two minutes of assignment | Full refund queued |
| CANCEL-03 | P0 | Cancel after free window | ₹99 fee; 80% driver compensation; balance refund queued |
| CANCEL-04 | P0 | Cancel during trip | Normal cancellation rejected |
| RELEASE-01 | P1 | Driver releases before start | Returns to searching; strike; driver offline |
| REFUSE-01 | P1 | Unsafe vehicle after arrival/check | Terminal state; ₹99 compensation; remaining refund queued |
| REFUSE-02 | P0 | Unsafe-vehicle refusal before arrival | Rejected |
| REFUSE-03 | P1 | Immediate participant safety risk | Safety-refused state; driver offline; incident created; refund/payout remains a documented human decision |

## 11. Location and share link

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| LOC-01 | P1 | Driver grants geolocation | Latest location posts |
| LOC-02 | P0 | Owner posts as driver | 403 |
| LOC-03 | P0 | Unassigned driver posts | 403 |
| LOC-04 | P1 | Owner refreshes active trip | Latest location visible |
| SHARE-01 | P1 | Open trusted link in signed-out browser | Read-only trip status visible |
| SHARE-02 | P0 | Inspect trusted link | No phone, OTP, notes or full registration |
| SHARE-03 | P2 | Driver closes/suspends browser | UI clearly avoids claiming background tracking |

## 12. Incidents and ratings

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| INC-01 | P1 | Participant submits 20+ character report | Open incident created |
| INC-02 | P0 | Non-participant reports trip | Rejected |
| INC-03 | P0 | Evidence path belongs to another user | Rejected |
| INC-04 | P1 | Admin opens report | Signed evidence links available |
| INC-05 | P1 | Admin resolves with note | Resolved status/audit recorded |
| RATE-01 | P1 | Each participant rates completed trip | One rating each |
| RATE-02 | P0 | Same participant submits rating again | Existing rating is updated; no duplicate row |
| RATE-03 | P0 | Rate before completion | Rejected |

## 13. Admin operations

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| ADM-01 | P1 | Approve/reject/suspend/restore driver | State and audit log updated |
| ADM-02 | P0 | Suspend driver with active trip | Blocked |
| ADM-03 | P1 | Mark pending payout paid | Ledger paid timestamp set |
| ADM-04 | P0 | Mark paid ledger again | Invalid transition rejected |
| ADM-05 | P1 | Mark refund completed | Payment refunded |
| ADM-06 | P0 | Invalid payment-state action | Rejected |

## 14. Mobile/PWA

| ID | Priority | Test | Expected result |
|---|---:|---|---|
| PWA-01 | P1 | Android install | Standalone icon/app launch |
| PWA-02 | P1 | iPhone Add to Home Screen | Standalone launch |
| PWA-03 | P1 | Owner form on small screen | No horizontal overflow; controls usable |
| PWA-04 | P1 | Driver trip controls on phone | Status/OTP/location actions usable |
| PWA-05 | P1 | Emergency/support links | Correct phone/email actions |

## 15. Required deployed dress rehearsal

Use a non-public pilot slot and test with two physical people/phones:

1. Admin approves driver.
2. Owner pays a controlled small/internal test using the configured process.
3. Admin verifies.
4. Driver accepts.
5. Participants meet and confirm identity/vehicle.
6. Start OTP succeeds.
7. Share link opens on a third device.
8. Latest location updates.
9. End OTP succeeds.
10. Ledger and rating appear.
11. Operator reconciles payment and payout.
12. Delete or anonymize test evidence where appropriate.

Document date, tester names, devices, commit SHA, deployment URL and every defect before declaring pilot-ready.
