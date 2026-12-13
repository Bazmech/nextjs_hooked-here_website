/**
 * The public catch log at `/catchlog` is cached until a log joins or leaves it.
 * Branch keys look like `production` or `preview/feature-name`.
 */
export function publicCatchLogTag(branchKey: string) {
  const safe = branchKey
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `public-catch-log-${safe || "unknown"}`;
}

/**
 * One public log page at `/catchlog/[id]`.
 * It stays cached while that log is public, including across photograph edits,
 * and is dropped when the log is made private or deleted. Making it public
 * again also drops a cached not-found from while it was private.
 */
export function publicLogPageTag(branchKey: string, logId: string) {
  const id = logId.toLowerCase().replace(/[^a-f0-9-]+/g, "");
  return `${publicCatchLogTag(branchKey)}-log-${id || "unknown"}`;
}

export function publicListingMembershipChanged(
  before: "private" | "public" | null | undefined,
  after: "private" | "public" | null | undefined,
) {
  return (before === "public") !== (after === "public");
}
