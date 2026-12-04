export type AppRole = "owner" | "driver" | "admin";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "suspended";
export type Transmission = "manual" | "automatic";
export type FuelType = "petrol" | "diesel" | "cng" | "hybrid" | "electric";
export type FareTier = "local" | "extended";
export type TripStatus =
  | "awaiting_payment"
  | "payment_review"
  | "searching"
  | "driver_assigned"
  | "driver_en_route"
  | "driver_arrived"
  | "vehicle_check"
  | "trip_in_progress"
  | "completed"
  | "cancelled"
  | "vehicle_unsafe"
  | "safety_refused"
  | "disputed";
export type PaymentStatus =
  | "pending"
  | "submitted"
  | "paid"
  | "refund_pending"
  | "refunded"
  | "partially_refunded"
  | "failed";

export interface Profile {
  id: string;
  fullName: string;
  phone: string;
  role: AppRole;
  approvalStatus: ApprovalStatus;
  isAvailable: boolean;
  reliabilityStrikes: number;
  currentZoneId: string | null;
  suspensionReason: string | null;
  createdAt: string;
}

export interface Zone {
  id: string;
  name: string;
  city: string;
  active: boolean;
  sortOrder: number;
}

export interface DriverVerification {
  driverId: string;
  licenseNumber: string;
  dateOfBirth: string;
  licenseExpiry: string;
  experienceYears: number;
  canDriveManual: boolean;
  canDriveAutomatic: boolean;
  canDriveEv: boolean;
  emergencyContactName: string;
  emergencyContactPhone: string;
  payoutUpi: string;
  profilePhotoPath: string | null;
  licensePath: string | null;
  identityPath: string | null;
  verificationNotes?: string | null;
  verifiedAt?: string | null;
  complete: boolean;
  profilePhotoUrl?: string | null;
  licenseUrl?: string | null;
  identityUrl?: string | null;
}

export interface PersonSummary {
  id: string;
  fullName: string;
  phone?: string;
  approvalStatus?: ApprovalStatus;
  ratingAverage?: number | null;
}

export interface VehicleSummary {
  id: string;
  ownerId: string;
  registrationNumber: string;
  makeModel: string;
  transmission: Transmission;
  fuelType: FuelType;
  seatCount: number;
  insuranceValidUntil: string;
  pucValidUntil: string | null;
}

export interface TripLocation {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  recordedAt: string;
}

export interface TripView {
  id: string;
  ownerId?: string;
  driverId?: string | null;
  vehicleId?: string;
  vehicle?: VehicleSummary | null;
  owner?: PersonSummary | null;
  driver?: PersonSummary | null;
  pickupZone: Zone;
  dropZone: Zone;
  pickupAddress: string;
  destinationAddress: string;
  pickupLatitude: number | null;
  pickupLongitude: number | null;
  fareTier: FareTier;
  passengerCount: number;
  notes: string;
  status: TripStatus;
  paymentStatus: PaymentStatus;
  baseFarePaise: number;
  nightFeePaise: number;
  totalFarePaise: number;
  driverEarningPaise: number;
  platformFeePaise: number;
  cancellationFeePaise: number;
  cancellationReason: string | null;
  cancellationActor: string | null;
  safetyReason: string | null;
  shareToken?: string;
  startOtp?: string | null;
  endOtp?: string | null;
  latestLocation?: TripLocation | null;
  createdAt: string;
  updatedAt: string;
  paidAt?: string | null;
  assignedAt?: string | null;
  enRouteAt?: string | null;
  arrivedAt?: string | null;
  vehicleCheckedAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
}

export interface OwnerTripsResponse {
  active: TripView[];
  history: TripView[];
}

export interface DriverTripsResponse {
  available: TripView[];
  active: TripView[];
  history: TripView[];
  earnings: { pendingPaise: number; paidPaise: number };
}

export interface PaymentReview {
  id: string;
  tripId: string;
  amountPaise: number;
  manualUtr: string;
  createdAt: string;
  owner: PersonSummary | null;
  trip: TripView | null;
}

export interface IncidentView {
  id: string;
  tripId: string;
  reporterId: string;
  reporter?: PersonSummary | null;
  category: string;
  description: string;
  emergencyServicesContacted: boolean;
  policeReference: string;
  insurerReference: string;
  evidencePaths: string[];
  evidenceUrls?: string[];
  status: "open" | "resolved" | "dismissed";
  resolutionNote: string | null;
  createdAt: string;
}

export interface LedgerEntry {
  id: string;
  driverId: string;
  tripId: string;
  entryType: string;
  amountPaise: number;
  status: "pending" | "paid" | "void";
  note: string;
  createdAt: string;
  driver?: PersonSummary | null;
}
