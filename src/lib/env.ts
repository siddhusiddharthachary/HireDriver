export type PaymentMode = "demo" | "manual_upi";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function getSupabasePublicEnv() {
  return {
    url: required("NEXT_PUBLIC_SUPABASE_URL"),
    publishableKey: required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
  };
}

export function getSupabaseServiceEnv() {
  return {
    ...getSupabasePublicEnv(),
    serviceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY"),
  };
}

export function getAppUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

export function getPaymentMode(): PaymentMode {
  const mode = process.env.PAYMENT_MODE || "demo";
  if (!(["demo", "manual_upi"] as const).includes(mode as PaymentMode)) {
    throw new Error(`Unsupported PAYMENT_MODE: ${mode}`);
  }
  return mode as PaymentMode;
}

export function getManualUpiConfig() {
  return {
    upiId: required("MANUAL_UPI_ID"),
    payeeName: process.env.MANUAL_UPI_PAYEE_NAME || "HireDriver",
  };
}

export function demoPaymentsAllowed(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_PRODUCTION_DEMO_PAYMENTS === "true";
}
