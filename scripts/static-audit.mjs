import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const failures = [];
const checks = [];

function pass(message) {
  checks.push(message);
}
function fail(message) {
  failures.push(message);
}
function exists(relative) {
  return fs.existsSync(path.join(root, relative));
}
function read(relative) {
  return fs.readFileSync(path.join(root, relative), "utf8");
}
function walk(directory) {
  const output = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (["node_modules", ".next", ".git"].includes(entry.name)) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...walk(full));
    else output.push(full);
  }
  return output;
}

const critical = [
  "package.json",
  ".env.example",
  "src/app/layout.tsx",
  "src/app/api/health/route.ts",
  "src/lib/supabase/admin.ts",
  "public/manifest.webmanifest",
  "public/icon-192.png",
  "public/icon-512.png",
  "supabase/migrations/001_initial.sql",
  "supabase/seed.sql",
  "supabase/smoke_test.sql",
];
for (const file of critical) {
  if (exists(file)) {
    pass(`Found ${file}`);
  } else {
    fail(`Missing ${file}`);
  }
}

try {
  const packageJson = JSON.parse(read("package.json"));
  if (!packageJson.scripts?.verify) fail("package.json is missing the verify script.");
  else pass("package.json scripts are present.");
} catch (error) {
  fail(`package.json is invalid JSON: ${error.message}`);
}

try {
  const manifest = JSON.parse(read("public/manifest.webmanifest"));
  if (manifest.name !== "HireDriver" || manifest.display !== "standalone") {
    fail("PWA manifest does not contain the expected HireDriver standalone settings.");
  } else {
    pass("PWA manifest is valid.");
  }
} catch (error) {
  fail(`PWA manifest is invalid JSON: ${error.message}`);
}

const envExample = read(".env.example");
if (/NEXT_PUBLIC_.*(?:SECRET|SERVICE_ROLE|PASSWORD|PRIVATE)/i.test(envExample)) {
  fail("A secret-looking environment variable is prefixed with NEXT_PUBLIC_.");
} else {
  pass("No server secret is exposed through a NEXT_PUBLIC_ name.");
}
if (/NEXT_PUBLIC_SUPABASE_URL=.*\/(?:rest|auth|storage)\/v1/i.test(envExample)) {
  fail("The Supabase URL example contains an API path instead of the project root.");
} else {
  pass("Supabase URL example uses the project-root shape.");
}

const sourceFiles = walk(path.join(root, "src")).filter((file) => /\.(?:ts|tsx)$/.test(file));
for (const file of sourceFiles) {
  const content = fs.readFileSync(file, "utf8");
  const importPattern = /(?:from\s+|import\s*\()(["'])(@\/[^"']+)\1/g;
  for (const match of content.matchAll(importPattern)) {
    const alias = match[2].slice(2);
    const base = path.join(root, "src", alias);
    const candidates = [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`, path.join(base, "index.ts"), path.join(base, "index.tsx")];
    if (!candidates.some(fs.existsSync)) {
      fail(`Unresolved local import ${match[2]} in ${path.relative(root, file)}.`);
    }
  }
}
if (!failures.some((item) => item.startsWith("Unresolved local import"))) {
  pass("All @/ local imports resolve to project files.");
}

const adminOverviewRoute = read("src/app/api/admin/overview/route.ts");
if (adminOverviewRoute.includes("driver_profiles!driver_profiles_driver_id_fkey(*)")) {
  pass("Admin overview disambiguates the driver profile relationship.");
} else {
  fail("Admin overview must select driver_profiles through driver_profiles_driver_id_fkey.");
}

const migration = read("supabase/migrations/001_initial.sql");
const requiredSql = [
  "create table public.trips",
  "create table public.driver_profiles",
  "create table public.incidents",
  "create or replace function public.accept_trip",
  "create or replace function public.start_trip",
  "create or replace function public.complete_trip",
  "revoke insert, update, delete on all tables in schema public from anon, authenticated",
  "grant execute on function public.accept_trip",
  "driver-documents",
  "incident-evidence",
];
for (const marker of requiredSql) {
  if (migration.includes(marker)) {
    pass(`SQL marker present: ${marker}`);
  } else {
    fail(`SQL marker missing: ${marker}`);
  }
}
const dollarQuotes = (migration.match(/\$\$/g) ?? []).length;
if (dollarQuotes % 2 !== 0) fail("SQL migration has an unmatched $$ delimiter.");
else pass("SQL function delimiters are balanced.");

for (const file of walk(root)) {
  const relative = path.relative(root, file).replaceAll("\\", "/");
  if (relative === ".env.local" || relative.endsWith(".png")) continue;
  let content;
  try { content = fs.readFileSync(file, "utf8"); } catch { continue; }
  const leaked = content.match(/sb_secret_(?!REPLACE_ME)[A-Za-z0-9_-]{16,}/g);
  if (leaked) fail(`Potential Supabase secret found in ${relative}.`);
}
if (!failures.some((item) => item.startsWith("Potential Supabase secret"))) {
  pass("No embedded Supabase secret was detected in distributable files.");
}

for (const message of checks) console.log(`PASS: ${message}`);
if (failures.length) {
  console.error("\nStatic audit failed:");
  for (const message of failures) console.error(`FAIL: ${message}`);
  process.exit(1);
}
console.log(`\nStatic audit passed with ${checks.length} checks.`);
