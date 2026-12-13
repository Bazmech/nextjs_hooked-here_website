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

export function publicListingMembershipChanged(
  before: "private" | "public" | null | undefined,
  after: "private" | "public" | null | undefined,
) {
  return (before === "public") !== (after === "public");
}
