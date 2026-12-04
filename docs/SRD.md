# HireDriver V1 — Software Requirements Document

**Version:** 1.0 closed beta  
**Product:** HireDriver  
**Initial market:** Hyderabad West, Telangana, India  
**Application type:** responsive installable web application (PWA)  
**Primary roles:** Owner, Driver, Administrator

## 1. Product definition

HireDriver connects a person who possesses a private four-wheeler with a manually approved driver for an immediate point-to-point trip. The approved driver reaches the pickup point and drives the owner's car. The owner or another authorised adult declared by the owner remains inside the car throughout the trip.

The V1 exists to test four hypotheses:

1. Owners will pay a simple fixed amount for a one-time driver.
2. Approved drivers will go online by zone and accept suitable requests.
3. The pickup-to-start process can be made trustworthy using verification, vehicle declarations and OTPs.
4. A small operations team can handle payment review, driver approval, payouts and incidents manually before automation is justified.

## 2. Frozen answers to the 30 product questions

### 1. Must the owner remain in the car?

Yes. The owner or an authorised adult identified by the owner must remain in the car for the complete trip. A HireDriver driver may never take the vehicle alone, keep the keys after completion or use the vehicle for another purpose.

### 2. Immediate or scheduled?

Immediate only. V1 has no future booking or reservation calendar.

### 3. Geographic coverage?

Both pickup and destination must be inside one of the six active Hyderabad-West pilot zones:

- HITEC City
- Madhapur
- Kondapur
- Gachibowli
- Financial District
- Jubilee Hills

Administrators may deactivate zones in the database, but V1 contains no zone-management UI.

### 4. Who can register as a driver?

Registration is technically available, but activation is invite-only and manual. The pilot accepts drivers who:

- Are at least 21 years old
- Have at least two years of driving experience
- Hold a valid four-wheeler driving licence
- Complete the required profile and document upload
- Are reviewed and approved by an administrator

### 5. How is the licence verified?

The driver uploads a licence image/PDF and enters number and expiry date. An administrator manually checks the document and any official record available to the operator before approval. Any later change to verification details forces re-review.

### 6. Is other identity verification required?

Yes. The driver supplies:

- Full name
- Email and phone
- Date of birth
- Profile photograph
- Driving-licence document
- Separate identity document
- Emergency-contact name and phone
- Payout UPI ID

A formal third-party background check is a gate for public launch, not part of the free V1 code.

### 7. Supported vehicles?

Private light motor vehicles with two to seven seats:

- Hatchbacks
- Sedans
- SUVs
- Electric passenger cars

Excluded:

- Two-wheelers
- Commercial/public-service/taxi vehicles
- Learner vehicles
- Vehicles above seven seats
- Specialised, vintage or high-performance vehicles requiring additional approval

### 8. Is transmission required?

Yes. The owner selects manual or automatic and identifies the fuel type. Drivers declare manual, automatic and EV capabilities. Only compatible requests are displayed and accepted.

### 9. Assignment method?

The request is shown to eligible online drivers in the pickup zone. The first compatible approved driver to accept wins atomically. Database locking prevents two drivers from receiving the same request.

### 10. What does a driver see before accepting?

Before acceptance:

- Pickup zone
- Destination zone
- Fare and tier
- Car make/model
- Transmission and fuel type
- Passenger count
- Owner's first name
- Masked registration suffix

Hidden until acceptance:

- Exact pickup and destination addresses
- Full registration number
- Owner phone
- Owner notes

### 11. Pricing?

- **Local:** ₹299, owner declares up to 10 km and 60 minutes
- **Extended:** ₹449, owner declares up to 20 km and 90 minutes
- **Night:** additional ₹100 for a request created between 10:00 p.m. and 5:59 a.m. India time
- **No surge pricing**
- **No waiting fee**

V1 deliberately avoids a paid maps API. The owner selects the tier and the operator manually reviews abuse.

### 12. When does billing begin?

The full quoted amount is paid before the request becomes visible to drivers. The trip itself begins only after vehicle inspection and successful start OTP entry.

### 13. Is waiting charged?

No. V1 does not calculate waiting time. Operations may suspend owners who repeatedly keep drivers waiting or misuse the service.

### 14. Payment method?

Online only.

- `demo` mode for local/invited testing
- `manual_upi` mode for the first live pilot
- No cash

The manual UPI request becomes searchable only after an administrator independently verifies receipt. A screenshot alone is not proof.

### 15. When is the driver paid?

A completed trip creates a pending ledger entry. Operations pays the driver externally on the next business day and marks the entry paid. An open incident may hold the payout during initial review.

### 16. How are start and completion confirmed?

The owner sees separate four-digit start and end OTPs. The driver enters:

- Start OTP only after arrival and vehicle check
- End OTP only after reaching the destination and returning control/keys

Five failed attempts lock that OTP for ten minutes.

### 17. Can the destination change after start?

No. The owner must report an emergency/incident or finish at a safe location and create another request later. Destination changes and fare recalculation are deferred.

### 18. Driver cancels/no-shows?

Before trip start, the driver can release the request with a reason. The request returns to the search pool, the driver receives a reliability strike and is taken offline. Operations may suspend repeated offenders.

### 19. Owner cancels after assignment?

- Free while still searching
- Free during the first two minutes after assignment
- After the free window and before trip start: ₹99 retained; 80% is credited to the driver and the balance is queued for refund
- In-progress/disputed trips cannot be cancelled through the normal action

All actual refunds are manually processed in V1.

### 20. Tired, intoxicated, aggressive or unsafe owner?

A cooperative tired or intoxicated adult is within the intended use case. The driver may refuse or stop when there is aggression, harassment, illegal activity, an unconscious customer without a responsible companion, excessive passengers or an immediate safety threat. Emergency services should be contacted when needed.

### 21. Unsafe or noncompliant vehicle?

The driver may refuse after arrival/vehicle-check for visibly unsafe brakes, tyres, lights, steering, severe damage, missing required documents or another material safety concern. The driver records a reason and may upload evidence. For a validated paid request, ₹99 is credited as arrival compensation and the remaining amount enters the refund queue.

### 22. Minimum safety features?

V1 includes:

- Manual driver verification and approval
- Driver profile/photo/licence status
- Vehicle document declarations
- Transmission/EV capability matching
- Separate start/end OTPs
- Location snapshots while active-trip page remains open
- Trusted read-only share link
- Call-112 shortcut
- Configurable support phone/email
- Safety-refusal action
- Incident report with private evidence
- Administrator suspension and review

It does not provide native background GPS or guarantee emergency response.

### 23. Accident report fields?

Either participant can report:

- Category
- Description
- Whether emergency services were contacted
- Police reference
- Insurer reference
- Up to eight private images/PDF evidence files
- Trip and participant timestamps already held by the platform

### 24. Platform role in incidents?

Operations records the report, preserves evidence, contacts participants, may suspend accounts, helps exchange insurer/police references and records a resolution. It does not unilaterally determine criminal, civil or insurance liability. Refunds and driver payouts for safety/dispute cases are deliberately held for a documented human decision in V1 rather than being decided automatically.

### 25. Traffic fines?

V1 terms should state the intended allocation:

- A moving violation committed while the hired driver controls the vehicle is normally the driver's responsibility.
- Registration, insurance, PUC, vehicle-condition or owner-instruction violations are normally the owner's responsibility.

Actual liability depends on evidence and applicable law. The administrator records disputes but does not automatically debit either party.

### 26. Vehicle damage?

The owner's motor-insurance process is the primary claim route. HireDriver supplies its records. The platform does not automatically charge the driver merely because damage is alleged; evidence, insurer findings, admission or legal determination is required.

### 27. Route/timestamp retention?

Trip and state timestamps are retained as operational records. Normal location snapshots have a 180-day pilot baseline, after which operations may delete those not linked to an incident. Incident-linked records remain under a longer case/legal hold. This is a product baseline, subject to the final privacy and legal review.

### 28. Ratings?

After a completed trip, owner and driver may each submit one 1–5 rating with predefined tags. Safety reports are separate from ratings. Administrators use repeated poor ratings as a review signal, not as automatic proof.

### 29. Ban evasion?

Unique constraints and manual checks use:

- Phone number
- Driving-licence number
- Payout UPI ID
- Identity/profile documents

The platform does not rely on device identity alone. Public launch requires a more formal identity/background provider.

### 30. Exact first-release boundary?

- Invite-only Hyderabad-West closed beta
- Approximate operating target: 20 drivers and 100 owners
- Immediate trips only
- Private four-wheelers only
- Six seeded zones
- Up to 20 km / 90 minutes by owner declaration
- Fixed pricing and online payment
- Manual driver approval
- Manual UPI verification/refunds/payouts
- OTP start/end
- Foreground web location sharing
- Manual incident handling
- Installable PWA
- No city-wide public marketplace

## 3. Roles

### Owner

Can:

- Register and sign in
- Maintain name/phone
- Request one active trip
- Enter car, document, pickup and destination details
- Pay or submit UPI reference
- Track assignment/status/location
- View start/end OTPs
- Cancel before start according to policy
- Share a trusted tracking link
- Report incidents and rate the driver

Cannot:

- Request a trip without being present/authorising an accompanying adult
- Have more than one active request
- Change an in-progress destination
- Approve drivers or payments

### Driver

Can:

- Register and submit verification
- Select compatible vehicle capabilities
- Go online in one zone after approval
- View masked compatible requests
- Atomically accept one request
- Progress through en route, arrived and vehicle check
- Start/end with owner OTP
- Share foreground location
- Release before start with a strike
- Refuse unsafe vehicle/safety risk
- View earnings and submit incidents/ratings

Cannot:

- Self-approve
- See exact details before acceptance
- Hold more than one active trip
- Stay online after accepting or finishing until explicitly re-enabled
- Alter operational database records directly

### Administrator

Can:

- Review driver profile and signed private documents
- Approve, reject, suspend or restore drivers
- Verify/reject manual payments
- Process refund records
- Review all trips
- Resolve/dismiss incidents
- Mark payouts paid
- View audit-relevant records

## 4. Functional requirements

### Authentication and accounts

- Email/password authentication through Supabase
- Role selected at signup: owner or driver
- Owners initially approved; drivers initially pending
- Profile record automatically created by database trigger
- Administrator promotion only by controlled SQL/bootstrap process

### Driver verification

- Required DOB, licence number/expiry, experience, capability, emergency contact and UPI
- Required profile, licence and identity uploads
- Files stored under driver-owned private bucket folder
- Saving verification changes sets non-suspended driver to pending
- Approval blocked unless age, expiry, experience and files are valid

### Trip request

- Active zone IDs required
- Exact pickup/destination address required
- Optional pickup browser geolocation
- Vehicle registration/model/transmission/fuel/seats required
- Insurance date required and current
- PUC required/current for non-EV
- Passenger count must leave one seat for driver
- Presence and document declarations required
- One active owner request enforced in database

### Payment

- Demo confirmation blocked in production unless explicitly enabled
- Manual UPI reference unique and reviewed by admin
- Only paid requests enter `searching`
- Submitted payments cancelled before verification appear in refund review if funds are later confirmed

### Matching and trip state

```text
awaiting_payment
    → payment_review (manual UPI)
    → searching
    → driver_assigned
    → driver_en_route
    → driver_arrived
    → vehicle_check
    → trip_in_progress
    → completed
```

Terminal/exception states:

```text
cancelled
vehicle_unsafe
safety_refused
disputed
```

### Location

- Driver browser requests geolocation permission during active trip
- Route handler accepts only assigned driver's location
- UI throttles posts to avoid excessive writes
- Latest coordinate shown to participants/trusted-share link
- No background guarantee after browser/tab closes

### Incidents and ratings

- Only trip participants can create an incident/rating through server routes
- Evidence path must belong to reporter's private folder
- Incident moves trip to disputed when appropriate
- One rating per author per trip

## 5. Non-functional requirements

### Security

- No secret key in browser bundle or Git
- Browser table writes revoked
- RLS enabled on all application tables
- Server routes authenticate every action and enforce role/ownership
- Transaction functions execute only for service role
- Private file storage with short signed links
- Atomic matching and database uniqueness constraints
- Input validation at API and database layers
- Administrator audit records

### Reliability

- Critical state transitions performed in PostgreSQL transactions/functions
- Duplicate completion does not duplicate the main trip ledger entry
- Driver/owner active-trip uniqueness at database level
- Payment and UTR uniqueness
- OTP attempt counter and lockout

### Performance target

For the closed beta:

- Normal page/API response target under two seconds on healthy free-tier infrastructure
- Up to 100 owners / 20 drivers, not a city-scale SLA
- 30 available requests and 100 history items per driver response
- 150 recent trips in admin overview

### Accessibility/responsiveness

- Responsive for modern mobile and desktop browsers
- Semantic labels and keyboard-usable native controls
- High-contrast status chips and action buttons
- PWA manifest and icons

## 6. Acceptance criteria

V1 is accepted only when:

1. Database migration, seed and smoke test pass.
2. `npm run verify` passes on the personal laptop.
3. Owner, driver and admin can register/access their correct dashboards.
4. Driver cannot go online before approval.
5. Incompatible driver cannot accept a request.
6. Two drivers cannot both accept the same trip.
7. Start/end OTP and lockout work.
8. Completed trip creates one driver ledger entry.
9. Cancellation and unsafe-vehicle refund/compensation calculations match policy.
10. Private documents are not publicly accessible.
11. Deployed `/api/health` reports reachable database.
12. A complete deployed test succeeds on two physical phones.
13. Legal/insurance gates are completed before any public/non-simulated operation.
