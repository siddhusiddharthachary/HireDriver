# HireDriver V1 — Operations Runbook

## 1. Operating model

V1 requires a human administrator during every live pilot window. The administrator performs driver approval, manual payment verification, refund/payout tracking, incident triage and account suspension.

Never operate the pilot without a reachable support person.

## 2. Start-of-day checklist

1. Open the production health endpoint.
2. Confirm Supabase project is active and healthy.
3. Confirm Netlify's latest production deployment is successful.
4. Confirm support phone/email are staffed.
5. Confirm the receiving UPI account can be checked.
6. Review open incidents and pending refunds from the prior day.
7. Review approved drivers, licence expiries and suspensions.
8. Message invited drivers with operating hours and zones.
9. Confirm no unplanned public signup campaign is active.

## 3. Driver approval procedure

For each pending driver:

1. Match profile photo to the person through the approved manual process.
2. Check date of birth: at least 21 on approval date.
3. Check licence number, name, class and expiry.
4. Confirm at least two years' experience is plausible and documented according to the pilot process.
5. Check identity document and contact details.
6. Confirm manual/automatic/EV declarations.
7. Call or verify emergency contact according to policy.
8. Verify payout UPI name/ownership through the approved process.
9. Complete any required background verification.
10. Add a concise internal note and approve/reject.

Do not download documents to unmanaged/shared folders. Use signed in-app views and follow the retention policy.

## 4. Manual UPI verification

When a payment enters review:

1. Read trip ID, owner, amount and submitted UTR.
2. Check the actual receiving bank/merchant account—not a screenshot.
3. Match exact amount, UTR/reference and reasonable timestamp.
4. Ensure the UTR was not used for another trip.
5. Approve only when receipt is confirmed.
6. Reject/follow up when missing, mismatched or duplicated.
7. Record unusual cases in the operations log.

A verified request immediately becomes visible to eligible online drivers.

## 5. Monitor active trip states

Expected progression:

```text
searching → assigned → en route → arrived → vehicle check → in progress → completed
```

Investigate when:

- Searching exceeds the pilot's advertised availability window
- Assigned driver does not move to en route
- Driver remains arrived without vehicle check
- OTP lock occurs
- Active trip has no recent location and participants cannot be reached
- A safety/incident state appears

Do not assume GPS absence means danger; browser permission/tab suspension can stop V1 location posts. Contact participants using the stored numbers.

## 6. No-driver handling

1. Tell the owner availability is not guaranteed.
2. Ask available approved drivers in the selected zone to check the app.
3. Do not manually assign an incompatible or offline driver outside the product controls.
4. If no match is possible, have owner cancel while searching and process the full refund queue.
5. Record the unfulfilled request for demand analysis.

## 7. Driver release/no-show

When a driver releases:

- Request returns to searching.
- Driver receives one reliability strike and goes offline.
- Contact owner if delay is material.
- Contact driver for repeated releases/no-shows.
- Suspend only after reviewing evidence and ensuring no active trip.

## 8. Owner cancellation/refund

Review the calculated result:

- Searching: full paid amount
- Within two minutes of assignment: full paid amount
- Later pre-start cancellation: paid amount minus ₹99; 80% of ₹99 to driver

Process the external refund, then mark it completed. Never mark completed before initiating/confirming the actual transfer.

For a submitted UPI payment cancelled before verification, first determine whether funds actually arrived. If they arrived, process a refund; if not, mark not received/rejected according to the admin flow.

## 9. Unsafe vehicle

1. Ensure driver and owner are in a safe location.
2. Review reason and evidence.
3. Do not pressure a driver to operate a vehicle they reasonably believe is unsafe.
4. For a paid post-arrival refusal, review ₹99 arrival compensation and remaining refund.
5. Record recurring vehicle/document misuse on the owner account outside the app if required by the pilot policy.
6. Contact emergency/roadside help where appropriate; HireDriver does not provide towing.

## 10. Immediate safety concern

For threats, violence, medical emergency, collision, fire or other immediate danger:

1. Tell the participant to call **112** or call on their behalf when appropriate.
2. Do not delay emergency contact for in-app reporting.
3. Preserve trip ID, participants, last known location and timestamps.
4. Suspend relevant accounts after active safety is addressed and without stranding a participant.
5. Open/review the incident and collect references/evidence.
6. Notify the designated safety/legal contact.
7. Place any unsettled refund or driver payout on hold until a human decision is recorded.
8. Record the final external refund/payout action in the incident resolution note before closing the case.

## 11. Accident procedure

1. Prioritize health and scene safety.
2. Call 112/ambulance/police as required.
3. Participants should follow lawful accident and insurer procedures.
4. Preserve trip timeline, latest location and incident uploads.
5. Capture police and insurer reference numbers.
6. Do not admit liability on behalf of the platform, driver or owner.
7. Place payout on hold when the approved policy requires it.
8. Provide records only to authorized persons through an approved process.

## 12. Complaint/incident review

Severity suggestion:

| Severity | Examples | Initial action |
|---|---|---|
| Critical | Injury, collision, violence, missing person, criminal allegation | Emergency escalation, account hold, evidence preservation |
| High | Harassment, unsafe driving, significant damage, serious threat | Same-day contact and suspension review |
| Medium | Fine dispute, payment/refund dispute, repeated no-show | Review within operating day |
| Low | Usability issue, minor lateness, rating complaint | Normal support queue |

Resolution status does not mean legal liability was decided. Use the note to record the operational outcome, account action, refund/payout decision, external transaction reference when applicable, and next steps. Safety/dispute money handling is intentionally manual in V1.

## 13. Driver payout

1. Export/read pending ledger items.
2. Confirm trip completion and absence of any applicable hold.
3. Reconcile amount with fare rules.
4. Transfer externally to verified UPI/bank channel.
5. Mark entry paid only after transfer confirmation.
6. Retain reconciliation record according to accounting policy.

## 14. End-of-day

1. Ensure no trip is unexpectedly active.
2. Contact participants for any stalled trip.
3. Review open incidents/refunds/payments.
4. Pay/queue eligible driver earnings.
5. Record demand, fulfilment, cancellation and incident counts.
6. Take all drivers offline operationally after the window if needed.
7. Check storage/database usage.
8. Record defects with trip IDs but never put identity documents in GitHub issues.

## 15. Service outage

### Netlify/application outage

- Stop accepting new requests through public communication.
- Use participant contacts to safely close active trips.
- Check Netlify deploy/function logs.
- Roll back to a known-good deployment if a recent release caused the issue.

### Supabase outage/paused project

- Do not accept bookings.
- Check Supabase dashboard/project status.
- Restore/resume project.
- Verify health and one test account before reopening.

### Payment account unavailable

- Do not approve manual payments.
- Temporarily stop requests or communicate delayed verification.

## 16. Data maintenance

Review `supabase/maintenance.sql` before execution. It provides preview-first queries for:

- Location rows older than 180 days and not linked to incidents
- Drivers incorrectly left online during active assignments

Deletion statements are commented intentionally. Never run maintenance without a reviewed retention policy and backup/rollback plan.
