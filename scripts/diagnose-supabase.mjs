import dns from "node:dns/promises";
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

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    values[key] = value;
  }

  return values;
}

function fail(message) {
  console.error(`\nFAILED: ${message}`);
  process.exitCode = 1;
}

function errorCode(error) {
  if (!error || typeof error !== "object") return "UNKNOWN";
  const directCode = "code" in error && typeof error.code === "string" ? error.code : "";
  const cause = "cause" in error && error.cause && typeof error.cause === "object" ? error.cause : null;
  const causeCode = cause && "code" in cause && typeof cause.code === "string" ? cause.code : "";
  return causeCode || directCode || "UNKNOWN";
}

function errorMessage(error) {
  if (error instanceof Error) {
    const cause = error.cause;
    const causeMessage =
      cause && typeof cause === "object" && "message" in cause && typeof cause.message === "string"
        ? cause.message
        : "";
    return [error.message, causeMessage].filter(Boolean).join(" | ");
  }
  return String(error);
}

const localEnv = loadEnvFile(path.join(process.cwd(), ".env.local"));
const env = { ...localEnv, ...process.env };

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
];

const missing = required.filter((name) => !env[name]?.trim());
if (missing.length > 0) {
  fail(`Missing environment variables: ${missing.join(", ")}`);
  process.exit();
}

let projectUrl;
try {
  projectUrl = new URL(env.NEXT_PUBLIC_SUPABASE_URL.trim());
} catch {
  fail("NEXT_PUBLIC_SUPABASE_URL is not a valid absolute URL.");
  process.exit();
}

if (projectUrl.protocol !== "https:") {
  fail("NEXT_PUBLIC_SUPABASE_URL must use https.");
  process.exit();
}

if (projectUrl.pathname !== "/" && projectUrl.pathname !== "") {
  fail("NEXT_PUBLIC_SUPABASE_URL must be the project root. Remove /rest/v1, /auth/v1, or other paths.");
  process.exit();
}

const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.trim();
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY.trim();

console.log("HireDriver Supabase diagnostic");
console.log("--------------------------------");
console.log(`Project host: ${projectUrl.hostname}`);
console.log(`Publishable key shape: ${publishableKey.startsWith("sb_publishable_") ? "modern" : publishableKey.startsWith("eyJ") ? "legacy" : "unexpected"}`);
console.log(`Server key shape: ${serviceKey.startsWith("sb_secret_") ? "modern" : serviceKey.startsWith("eyJ") ? "legacy" : "unexpected"}`);
console.log(`System CA enabled: ${process.execArgv.includes("--use-system-ca") || process.env.NODE_USE_SYSTEM_CA === "1" ? "yes" : "no"}`);

try {
  const addresses = await dns.lookup(projectUrl.hostname, { all: true });
  console.log(`DNS: OK (${addresses.map((entry) => entry.address).join(", ")})`);
} catch (error) {
  fail(`DNS lookup failed: ${errorMessage(error)}`);
  process.exit();
}

const endpoint = new URL("/rest/v1/pilot_zones?select=id&limit=1", projectUrl);

try {
  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      apikey: serviceKey,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });

  const body = await response.text();

  if (response.ok) {
    console.log(`HTTPS/TLS: OK (HTTP ${response.status})`);
    console.log("Database REST API: OK");
    console.log("pilot_zones table: readable");
    console.log("\nDIAGNOSIS: HireDriver can reach its Supabase database successfully.");
    process.exit();
  }

  console.error(`HTTPS/TLS: OK (HTTP ${response.status})`);
  console.error(`Supabase response: ${body.slice(0, 800)}`);

  if (response.status === 401 || response.status === 403) {
    fail("The server key is invalid, inactive, copied from another project, or lacks the required privileges.");
  } else if (response.status === 404 || /pilot_zones|PGRST205|relation/i.test(body)) {
    fail("The pilot_zones table is missing in this Supabase project. Run the HireDriver migration, seed, and smoke test in the same project referenced by .env.local.");
  } else {
    fail(`Supabase returned HTTP ${response.status}. Review the response above.`);
  }
} catch (error) {
  const code = errorCode(error);
  const message = errorMessage(error);

  console.error(`Connection error code: ${code}`);
  console.error(`Connection error: ${message}`);

  if (code === "SELF_SIGNED_CERT_IN_CHAIN" || /self[- ]signed certificate/i.test(message)) {
    fail("TLS interception certificate is not trusted by Node.js. Run the system-CA diagnostic and start command supplied in the guide.");
  } else if (code === "ENOTFOUND") {
    fail("DNS could not resolve the Supabase host. Check the project URL, DNS, VPN, or network connection.");
  } else if (code === "ETIMEDOUT" || code === "UND_ERR_CONNECT_TIMEOUT" || /timeout/i.test(message)) {
    fail("The connection timed out. Check VPN, proxy, firewall, antivirus HTTPS inspection, or network restrictions.");
  } else if (code === "ECONNRESET" || code === "ECONNREFUSED") {
    fail("The network connection was reset or refused. Check VPN, proxy, firewall, and antivirus settings.");
  } else {
    fail(`Unexpected connection failure (${code}). Review the full error above.`);
  }
}
