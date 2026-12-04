export const APP_NAME = "HireDriver";
export const LOCAL_FARE_PAISE = 29_900;
export const EXTENDED_FARE_PAISE = 44_900;
export const NIGHT_FEE_PAISE = 10_000;
export const CANCELLATION_FEE_PAISE = 9_900;
export const DRIVER_SHARE_PERCENT = 80;
export const DRIVER_DOCUMENT_BUCKET = "driver-documents";
export const INCIDENT_EVIDENCE_BUCKET = "incident-evidence";
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_DOCUMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export const ACTIVE_TRIP_STATUSES = [
  "searching",
  "driver_assigned",
  "driver_en_route",
  "driver_arrived",
  "vehicle_check",
  "trip_in_progress",
  "disputed",
] as const;

export const TRIP_STATUS_LABELS: Record<string, string> = {
  awaiting_payment: "Awaiting payment",
  payment_review: "Payment under review",
  searching: "Looking for a driver",
  driver_assigned: "Driver assigned",
  driver_en_route: "Driver coming to you",
  driver_arrived: "Driver arrived",
  vehicle_check: "Vehicle check",
  trip_in_progress: "Trip in progress",
  completed: "Completed",
  cancelled: "Cancelled",
  vehicle_unsafe: "Vehicle unsafe",
  safety_refused: "Safety refusal",
  disputed: "Under review",
};

export const TRIP_STATUS_HELP: Record<string, string> = {
  awaiting_payment: "Pay the quoted pilot fare to publish this request.",
  payment_review: "An administrator is verifying your manual UPI payment.",
  searching: "Approved drivers in your pickup zone can accept this request.",
  driver_assigned: "A driver accepted. Contact details are now visible to both sides.",
  driver_en_route: "The driver is travelling to the pickup point.",
  driver_arrived: "Meet the driver and inspect the vehicle together.",
  vehicle_check: "The driver is completing the pre-trip safety checklist.",
  trip_in_progress: "Keep the app open for live location updates and emergency actions.",
  completed: "The trip was confirmed with the end OTP.",
  cancelled: "This request is closed.",
  vehicle_unsafe: "The driver declined because the vehicle appeared unsafe or non-compliant.",
  safety_refused: "The trip stopped because a participant reported an immediate safety concern. Support must review the incident and reconcile any refund or driver payment manually.",
  disputed: "Support is reviewing a report linked to this trip.",
};
