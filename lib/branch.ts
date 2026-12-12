import fs from "node:fs";

const UNSAFE = /[^a-z0-9._-]+/g;

export function sanitizeSegment(value: string) {
  const clean = value
    .toLowerCase()
    .replace(UNSAFE, "-")
    .replace(/\.\.+/g, ".")
    .replace(/^\.+/g, "")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  if (!clean || clean === "." || clean === "..") return "";
  return clean;
}

function localBranch() {
  try {
    const head = fs.readFileSync(".git/HEAD", "utf8").trim();
    const match = head.match(/^ref: refs\/heads\/(.+)$/);
    return match?.[1] ?? "local";
  } catch {
    return "local";
  }
}

function fallbackKey(env: string) {
  const ref = process.env.VERCEL_GIT_COMMIT_REF || localBranch();
  return `${env}/${sanitizeSegment(ref) || "local"}`;
}

/**
 * Isolates rows and blob folders per deployment.
 * Production is always `production`. Preview and local development
 * include the git branch, so they never read or write production data
 * even when they share one Neon database or one Blob store.
 * `DATA_BRANCH_KEY` can override non-production keys, but it cannot
 * point at production.
 */
export function getBranchKey() {
  const env = process.env.VERCEL_ENV || "development";
  if (env === "production") return "production";

  const fallback = fallbackKey(env);
  const override = process.env.DATA_BRANCH_KEY?.trim();
  if (!override) return fallback;

  const parts = override.split("/").slice(0, 2).map(sanitizeSegment).filter(Boolean);
  const key = parts.join("/");
  if (!key || key === "production" || key.startsWith("production/")) return fallback;
  if (parts[0] !== "development" && parts[0] !== "preview") return fallback;
  return key;
}

export function blobPrefix(branchKey = getBranchKey()) {
  return branchKey;
}
