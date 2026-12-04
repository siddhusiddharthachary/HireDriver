import fs from "node:fs";
import path from "node:path";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const values = {};
  for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

const local = loadEnvFile(path.join(process.cwd(), ".env.local"));
const env = { ...local, ...process.env };
const errors = [];
const warnings = [];

function requireValue(name) {
  const value = env[name]?.trim();
  if (!value) errors.push(`${name} is missing.`);
  return value || "";
}

const appUrl = requireValue("NEXT_PUBLIC_APP_URL");
const supabaseUrl = requireValue("NEXT_PUBLIC_SUPABASE_URL");
const publishable = requireValue("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const secret = requireValue("SUPABASE_SERVICE_ROLE_KEY");
const supportPhone = requireValue("NEXT_PUBLIC_SUPPORT_PHONE");
const supportEmail = requireValue("NEXT_PUBLIC_SUPPORT_EMAIL");
const mode = env.PAYMENT_MODE?.trim() || "demo";

try {
  const parsed = new URL(appUrl);
  if (!/^https?:$/.test(parsed.protocol)) errors.push("NEXT_PUBLIC_APP_URL must use http or https.");
} catch {
  errors.push("NEXT_PUBLIC_APP_URL must be a valid absolute URL.");
}

try {
  const parsed = new URL(supabaseUrl);
  if (parsed.protocol !== "https:") errors.push("NEXT_PUBLIC_SUPABASE_URL must use https.");
  if (!parsed.hostname.endsWith(".supabase.co")) warnings.push("Supabase URL does not end in .supabase.co; verify that it is intentional.");
  if (parsed.pathname !== "/" && parsed.pathname !== "") {
    errors.push("NEXT_PUBLIC_SUPABASE_URL must be the project root only. Remove /rest/v1, /auth/v1, /storage/v1, or any other path.");
  }
} catch {
  errors.push("NEXT_PUBLIC_SUPABASE_URL must be a valid absolute URL.");
}

if (!publishable.startsWith("sb_publishable_") && !publishable.startsWith("eyJ")) {
  warnings.push("The publishable key does not look like a modern sb_publishable_ key or a legacy anon JWT.");
}
if (!secret.startsWith("sb_secret_") && !secret.startsWith("eyJ")) {
  warnings.push("The server key does not look like a modern sb_secret_ key or a legacy service-role JWT.");
}
if (publishable && secret && publishable === secret) errors.push("Publishable and secret keys must not be identical.");
if (/REPLACE_ME|YOUR_/i.test(publishable)) errors.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY still contains a placeholder.");
if (/REPLACE_ME|YOUR_/i.test(secret)) errors.push("SUPABASE_SERVICE_ROLE_KEY still contains a placeholder.");
if (!/^\+?[0-9]{8,16}$/.test(supportPhone)) errors.push("NEXT_PUBLIC_SUPPORT_PHONE must be a real phone number using 8-16 digits and optional leading +.");
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) errors.push("NEXT_PUBLIC_SUPPORT_EMAIL must be a valid email address.");
if (/example\.com$/i.test(supportEmail) || /000000000000/.test(supportPhone)) {
  errors.push("Replace the example support phone and email before running the app.");
}

if (!new Set(["demo", "manual_upi"]).has(mode)) {
  errors.push("PAYMENT_MODE must be either demo or manual_upi.");
}
if (mode === "manual_upi") {
  const upiId = requireValue("MANUAL_UPI_ID");
  const payeeName = requireValue("MANUAL_UPI_PAYEE_NAME");
  if (/your-|replace|example/i.test(upiId) || !upiId.includes("@")) errors.push("MANUAL_UPI_ID must be a real receiving UPI ID.");
  if (/replace|example/i.test(payeeName)) errors.push("MANUAL_UPI_PAYEE_NAME must be the real payee name.");
}
if (mode === "demo") {
  warnings.push("Demo mode is for local or invited testing only. Keep ALLOW_PRODUCTION_DEMO_PAYMENTS=false for deployment.");
}
if (env.NODE_ENV === "production" && mode === "demo" && env.ALLOW_PRODUCTION_DEMO_PAYMENTS !== "true") {
  warnings.push("Production demo payments are disabled, as expected. Use manual_upi for the pilot deployment.");
}

for (const [name, value] of Object.entries(env)) {
  if (name.startsWith("NEXT_PUBLIC_") && /(SECRET|SERVICE_ROLE|PASSWORD|PRIVATE)/i.test(name) && value) {
    errors.push(`${name} appears to expose a secret to browser code.`);
  }
}

if (warnings.length) {
  console.warn("Environment warnings:");
  for (const warning of warnings) console.warn(`- ${warning}`);
}
if (errors.length) {
  console.error("Environment validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Environment looks valid for PAYMENT_MODE=${mode}.`);
console.log(`Supabase project root: ${supabaseUrl}`);
