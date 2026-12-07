import { handleApiError, ok } from "@/lib/api";
import { requireApiContext } from "@/lib/auth";
import { DRIVER_DOCUMENT_BUCKET, INCIDENT_EVIDENCE_BUCKET } from "@/lib/constants";
import { enrichTrips, TRIP_SELECT, type RawTrip } from "@/lib/trips";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type PersonRow = { id: string; full_name: string; phone: string };
type DriverProfileRow = {
  license_number: string;
  date_of_birth: string | null;
  license_expiry: string | null;
  experience_years: number | null;
  can_drive_manual: boolean;
  can_drive_automatic: boolean;
  can_drive_ev: boolean;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  payout_upi: string;
  verification_notes: string | null;
  verified_at: string | null;
  profile_photo_path: string | null;
  license_path: string | null;
  identity_path: string | null;
};
type DriverRow = {
  id: string;
  full_name: string;
  phone: string;
  approval_status: string;
  reliability_strikes: number;
  created_at: string;
  driver_profiles: DriverProfileRow | DriverProfileRow[] | null;
};
type PaymentRow = { id: string; trip_id: string; manual_utr: string | null; amount_paise: number; refund_amount_paise: number; status: string; created_at: string };
type IncidentRow = {
  id: string; trip_id: string; reporter_id: string; category: string; description: string; emergency_services_contacted: boolean;
  police_reference: string | null; insurer_reference: string | null; evidence_paths: string[] | null; status: string; resolution_note: string | null; created_at: string;
};
type LedgerRow = { id: string; driver_id: string; trip_id: string; entry_type: string; amount_paise: number; status: string; note: string | null; created_at: string };

export async function GET() {
  try {
    await requireApiContext(["admin"]);
    const admin = createAdminClient();
    const [driversResult, paymentsResult, tripsResult, incidentsResult, ledgerResult] = await Promise.all([
      admin
        .from("profiles")
        .select(
          "id, full_name, phone, approval_status, reliability_strikes, created_at, driver_profiles!driver_profiles_driver_id_fkey(*)",
        )
        .eq("role", "driver")
        .order("created_at", { ascending: false }),
      admin
        .from("payments")
        .select("id, trip_id, manual_utr, amount_paise, refund_amount_paise, status, created_at")
        .in("status", ["submitted", "refund_pending"])
        .order("created_at", { ascending: true }),
      admin.from("trips").select(TRIP_SELECT).order("created_at", { ascending: false }).limit(100),
      admin
        .from("incidents")
        .select("id, trip_id, reporter_id, category, description, emergency_services_contacted, police_reference, insurer_reference, evidence_paths, status, resolution_note, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      admin
        .from("driver_ledger")
        .select("id, driver_id, trip_id, entry_type, amount_paise, status, note, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: true }),
    ]);
    if (driversResult.error) throw driversResult.error;
    if (paymentsResult.error) throw paymentsResult.error;
    if (tripsResult.error) throw tripsResult.error;
    if (incidentsResult.error) throw incidentsResult.error;
    if (ledgerResult.error) throw ledgerResult.error;

    const trips = await enrichTrips((tripsResult.data ?? []) as unknown as RawTrip[]);
    const tripMap = new Map(trips.map((trip) => [trip.id, trip]));
    const peopleIds = [
      ...new Set([
        ...((incidentsResult.data ?? []) as IncidentRow[]).map((item) => item.reporter_id),
        ...((ledgerResult.data ?? []) as LedgerRow[]).map((item) => item.driver_id),
      ]),
    ];
    const { data: people } = peopleIds.length
      ? await admin.from("profiles").select("id, full_name, phone").in("id", peopleIds)
      : { data: [] };
    const peopleMap = new Map<string, PersonRow>(((people ?? []) as PersonRow[]).map((person) => [person.id, person]));

    const drivers = await Promise.all(
      ((driversResult.data ?? []) as DriverRow[]).map(async (driver) => {
        const detail = Array.isArray(driver.driver_profiles) ? driver.driver_profiles[0] : driver.driver_profiles;
        const signed = async (path: string | null) => {
          if (!path) return null;
          const { data } = await admin.storage.from(DRIVER_DOCUMENT_BUCKET).createSignedUrl(path, 10 * 60);
          return data?.signedUrl ?? null;
        };
        return {
          id: driver.id,
          fullName: driver.full_name,
          phone: driver.phone,
          approvalStatus: driver.approval_status,
          reliabilityStrikes: driver.reliability_strikes,
          createdAt: driver.created_at,
          verification: detail
            ? {
                licenseNumber: detail.license_number,
                dateOfBirth: detail.date_of_birth,
                licenseExpiry: detail.license_expiry,
                experienceYears: detail.experience_years,
                canDriveManual: detail.can_drive_manual,
                canDriveAutomatic: detail.can_drive_automatic,
                canDriveEv: detail.can_drive_ev,
                emergencyContactName: detail.emergency_contact_name,
                emergencyContactPhone: detail.emergency_contact_phone,
                payoutUpi: detail.payout_upi,
                verificationNotes: detail.verification_notes,
                verifiedAt: detail.verified_at,
                profilePhotoUrl: await signed(detail.profile_photo_path),
                licenseUrl: await signed(detail.license_path),
                identityUrl: await signed(detail.identity_path),
                complete: Boolean(
                  detail.license_number && detail.date_of_birth && detail.license_expiry && detail.experience_years !== null &&
                    (detail.can_drive_manual || detail.can_drive_automatic) && detail.profile_photo_path &&
                    detail.license_path && detail.identity_path && detail.payout_upi,
                ),
              }
            : null,
        };
      }),
    );

    const incidents = await Promise.all(
      ((incidentsResult.data ?? []) as IncidentRow[]).map(async (incident) => {
        const urls = await Promise.all(
          (incident.evidence_paths ?? []).map(async (path: string) => {
            const { data } = await admin.storage.from(INCIDENT_EVIDENCE_BUCKET).createSignedUrl(path, 10 * 60);
            return data?.signedUrl ?? null;
          }),
        );
        const person = peopleMap.get(incident.reporter_id);
        return {
          id: incident.id,
          tripId: incident.trip_id,
          reporterId: incident.reporter_id,
          reporter: person ? { id: person.id, fullName: person.full_name, phone: person.phone } : null,
          category: incident.category,
          description: incident.description,
          emergencyServicesContacted: incident.emergency_services_contacted,
          policeReference: incident.police_reference,
          insurerReference: incident.insurer_reference,
          evidenceUrls: urls.filter(Boolean),
          status: incident.status,
          resolutionNote: incident.resolution_note,
          createdAt: incident.created_at,
        };
      }),
    );

    const payments = ((paymentsResult.data ?? []) as PaymentRow[]).map((payment) => ({
      id: payment.id,
      tripId: payment.trip_id,
      manualUtr: payment.manual_utr,
      amountPaise: payment.amount_paise,
      refundAmountPaise: payment.refund_amount_paise,
      status: payment.status,
      createdAt: payment.created_at,
      trip: tripMap.get(payment.trip_id) ?? null,
    }));
    const ledger = ((ledgerResult.data ?? []) as LedgerRow[]).map((entry) => {
      const person = peopleMap.get(entry.driver_id);
      return {
        id: entry.id,
        driverId: entry.driver_id,
        tripId: entry.trip_id,
        entryType: entry.entry_type,
        amountPaise: entry.amount_paise,
        status: entry.status,
        note: entry.note,
        createdAt: entry.created_at,
        driver: person ? { id: person.id, fullName: person.full_name, phone: person.phone } : null,
      };
    });

    return ok({
      metrics: {
        pendingDrivers: drivers.filter((driver) => driver.approvalStatus === "pending").length,
        paymentReviews: payments.length,
        activeTrips: trips.filter((trip) => !["completed", "cancelled", "vehicle_unsafe", "safety_refused"].includes(trip.status)).length,
        openIncidents: incidents.filter((incident) => incident.status === "open").length,
      },
      drivers,
      payments,
      trips,
      incidents,
      ledger,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
