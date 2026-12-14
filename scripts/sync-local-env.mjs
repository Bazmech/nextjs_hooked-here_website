import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const target = path.join(root, ".env.local");
const tempPreview = path.join(root, ".vercel", "pull-preview.env");
const tempDev = path.join(root, ".vercel", "pull-dev.env");
const secretsOptional = path.join(root, ".env.local.secrets");

const preserve = new Set([
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
]);

const wanted = new Set([
  "DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "POSTGRES_URL",
  "POSTGRES_URL_NON_POOLING",
  "BLOB_STORE_ID",
  "BLOB_READ_WRITE_TOKEN",
  "VERCEL_OIDC_TOKEN",
  "SENTRY_DSN",
  "NEXT_PUBLIC_SENTRY_DSN",
]);

function parseEnv(text) {
  const map = new Map();
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    map.set(key, value);
  }
  return map;
}

function isReal(value) {
  return Boolean(value && value !== "[SENSITIVE]" && value.trim().length > 0);
}

function quote(value) {
  if (!value) return "";
  if (/[\s#"'\\]/.test(value)) {
    return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }
  return value;
}

for (const [file, environment] of [
  [tempPreview, "preview"],
  [tempDev, "development"],
]) {
  spawnSync(
    "npx",
    ["--yes", "vercel", "env", "pull", file, "--environment", environment, "--yes"],
    { cwd: root, stdio: "inherit", shell: true },
  );
}

spawnSync(
  "npx",
  [
    "--yes",
    "vercel",
    "link",
    "--yes",
    "--project",
    "nextjs-hooked-here-website",
    "--scope",
    "bazmechs-projects",
  ],
  { cwd: root, stdio: "ignore", shell: true },
);

const merged = parseEnv(fs.existsSync(target) ? fs.readFileSync(target, "utf8") : "");

for (const file of [tempPreview, tempDev, secretsOptional]) {
  if (!fs.existsSync(file)) continue;
  for (const [key, value] of parseEnv(fs.readFileSync(file, "utf8"))) {
    if (!wanted.has(key) && !preserve.has(key)) continue;
    if (preserve.has(key) && isReal(merged.get(key))) continue;
    if (!isReal(value)) continue;
    merged.set(key, value);
  }
}

if (!isReal(merged.get("DATABASE_URL")) && isReal(merged.get("POSTGRES_URL"))) {
  merged.set("DATABASE_URL", merged.get("POSTGRES_URL"));
}
if (
  !isReal(merged.get("DATABASE_URL_UNPOOLED")) &&
  isReal(merged.get("POSTGRES_URL_NON_POOLING"))
) {
  merged.set("DATABASE_URL_UNPOOLED", merged.get("POSTGRES_URL_NON_POOLING"));
}

const neon = spawnSync(
  "npx",
  [
    "--yes",
    "neonctl",
    "connection-string",
    "--project-id",
    "sparkling-lab-28763044",
    "--pooled",
    "--output",
    "json",
  ],
  { cwd: root, encoding: "utf8", shell: true },
);

if (neon.status === 0 && neon.stdout.trim()) {
  try {
    const pooled = JSON.parse(neon.stdout).connection_uri;
    if (pooled) merged.set("DATABASE_URL", pooled);
  } catch {
    const pooled = neon.stdout.trim();
    if (pooled.startsWith("postgres")) merged.set("DATABASE_URL", pooled);
  }
}

const neonDirect = spawnSync(
  "npx",
  [
    "--yes",
    "neonctl",
    "connection-string",
    "--project-id",
    "sparkling-lab-28763044",
    "--output",
    "json",
  ],
  { cwd: root, encoding: "utf8", shell: true },
);

if (neonDirect.status === 0 && neonDirect.stdout.trim()) {
  try {
    const direct = JSON.parse(neonDirect.stdout).connection_uri;
    if (direct) merged.set("DATABASE_URL_UNPOOLED", direct);
  } catch {
    const direct = neonDirect.stdout.trim();
    if (direct.startsWith("postgres")) merged.set("DATABASE_URL_UNPOOLED", direct);
  }
}

const output = `# Neon. On Vercel these are injected by the connected Neon store.
DATABASE_URL=${quote(merged.get("DATABASE_URL") || "")}
DATABASE_URL_UNPOOLED=${quote(merged.get("DATABASE_URL_UNPOOLED") || "")}

# Private Vercel Blob store. On Vercel, BLOB_STORE_ID plus OIDC is enough.
# Local uploads also need BLOB_READ_WRITE_TOKEN from the Blob store.
BLOB_STORE_ID=${quote(merged.get("BLOB_STORE_ID") || "")}
BLOB_READ_WRITE_TOKEN=${quote(merged.get("BLOB_READ_WRITE_TOKEN") || "")}

# Clerk. Both are required before register and sign-in will open.
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${quote(merged.get("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY") || "")}
CLERK_SECRET_KEY=${quote(merged.get("CLERK_SECRET_KEY") || "")}

# Optional. Sentry stays off until a DSN is set.
SENTRY_DSN=${quote(merged.get("SENTRY_DSN") || "")}
NEXT_PUBLIC_SENTRY_DSN=${quote(merged.get("NEXT_PUBLIC_SENTRY_DSN") || "")}

# Optional. Override the non-production data partition. Cannot target production.
# DATA_BRANCH_KEY=development/my-branch
`;

let footer = "";
if (isReal(merged.get("VERCEL_OIDC_TOKEN"))) {
  footer += `\n# Refreshed by scripts/sync-local-env.mjs (expires in ~12 hours)\nVERCEL_OIDC_TOKEN=${quote(merged.get("VERCEL_OIDC_TOKEN"))}\n`;
}

fs.writeFileSync(target, output + footer);

for (const key of [
  "DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "BLOB_STORE_ID",
  "BLOB_READ_WRITE_TOKEN",
  "VERCEL_OIDC_TOKEN",
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
]) {
  console.log(`${key} ${isReal(merged.get(key)) ? "set" : "missing"}`);
}