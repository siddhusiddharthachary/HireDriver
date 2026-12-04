import { z } from "zod";

const phone = z.string().trim().min(8).max(16).regex(/^\+?[0-9]+$/, "Use a valid phone number");
const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date");

export const createTripSchema = z.object({
  pickupZoneId: z.string().uuid(),
  dropZoneId: z.string().uuid(),
  pickupAddress: z.string().trim().min(5).max(300),
  destinationAddress: z.string().trim().min(5).max(300),
  pickupLatitude: z.number().min(-90).max(90).nullable().optional(),
  pickupLongitude: z.number().min(-180).max(180).nullable().optional(),
  fareTier: z.enum(["local", "extended"]),
  passengerCount: z.number().int().min(1).max(6),
  notes: z.string().trim().max(500).optional().default(""),
  registrationNumber: z.string().trim().toUpperCase().min(6).max(20),
  makeModel: z.string().trim().min(2).max(100),
  transmission: z.enum(["manual", "automatic"]),
  fuelType: z.enum(["petrol", "diesel", "cng", "hybrid", "electric"]),
  seatCount: z.number().int().min(2).max(7),
  insuranceValidUntil: dateText,
  pucValidUntil: dateText.nullable(),
  ownerPresentConfirmed: z.literal(true),
  documentsConfirmed: z.literal(true),
}).superRefine((value, context) => {
  if (value.fuelType !== "electric" && !value.pucValidUntil) {
    context.addIssue({
      code: "custom",
      path: ["pucValidUntil"],
      message: "A valid PUC date is required for non-electric vehicles",
    });
  }
  if (value.passengerCount > value.seatCount - 1) {
    context.addIssue({
      code: "custom",
      path: ["passengerCount"],
      message: "Passengers cannot exceed the available seats after reserving the driver seat",
    });
  }
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone,
  isAvailable: z.boolean().optional(),
  currentZoneId: z.string().uuid().nullable().optional(),
});

export const updateDriverVerificationSchema = z.object({
  licenseNumber: z.string().trim().toUpperCase().min(5).max(30),
  dateOfBirth: dateText,
  licenseExpiry: dateText,
  experienceYears: z.number().int().min(2).max(60),
  canDriveManual: z.boolean(),
  canDriveAutomatic: z.boolean(),
  canDriveEv: z.boolean(),
  emergencyContactName: z.string().trim().min(2).max(100),
  emergencyContactPhone: phone,
  payoutUpi: z.string().trim().min(5).max(100),
  profilePhotoPath: z.string().trim().min(3).max(500),
  licensePath: z.string().trim().min(3).max(500),
  identityPath: z.string().trim().min(3).max(500),
}).refine((value) => value.canDriveManual || value.canDriveAutomatic, {
  message: "Select at least one transmission you can drive",
});

export const transitionTripSchema = z.object({
  status: z.enum(["driver_en_route", "driver_arrived", "vehicle_check"]),
});

export const otpSchema = z.object({ otp: z.string().regex(/^\d{4}$/, "Enter the four-digit OTP") });
export const cancellationSchema = z.object({ reason: z.string().trim().min(3).max(500) });
export const refusalSchema = z.object({
  type: z.enum(["vehicle_unsafe", "safety_refused"]),
  reason: z.string().trim().min(10).max(1000),
  evidencePaths: z.array(z.string().trim().min(3).max(500)).max(5).default([]),
});
export const locationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracyMeters: z.number().min(0).max(10000).nullable().optional(),
});
export const manualPaymentSchema = z.object({
  tripId: z.string().uuid(),
  utr: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6,30}$/, "Enter a valid UPI reference or UTR"),
});
export const paymentTripSchema = z.object({ tripId: z.string().uuid() });
export const incidentSchema = z.object({
  tripId: z.string().uuid(),
  category: z.enum([
    "accident",
    "unsafe_vehicle",
    "aggressive_behavior",
    "harassment",
    "traffic_fine",
    "vehicle_damage",
    "payment",
    "other",
  ]),
  description: z.string().trim().min(20).max(3000),
  emergencyServicesContacted: z.boolean().default(false),
  policeReference: z.string().trim().max(200).default(""),
  insurerReference: z.string().trim().max(200).default(""),
  evidencePaths: z.array(z.string().trim().min(3).max(500)).max(8).default([]),
});
export const ratingSchema = z.object({
  tripId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  tags: z.array(z.string().trim().min(1).max(50)).max(5).default([]),
});
export const adminDriverActionSchema = z.object({
  action: z.enum(["approve", "reject", "suspend", "restore"]),
  note: z.string().trim().max(500).default(""),
});
export const adminPaymentActionSchema = z.object({
  action: z.enum(["approve", "reject", "refund_completed", "refund_not_received"]),
});
export const adminIncidentActionSchema = z.object({
  action: z.enum(["resolve", "dismiss"]),
  note: z.string().trim().min(10, "Add a clear resolution note of at least 10 characters").max(1000),
});
