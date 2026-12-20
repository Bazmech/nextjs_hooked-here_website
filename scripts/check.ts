import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import sharp from "sharp";
import { catchLogs } from "../db/schema.ts";
import { getBranchKey, sanitizeSegment } from "../lib/branch.ts";
import {
  buildLogExport,
  exportFilename,
  logExportToCsv,
  logExportToJson,
  parseExportFormat,
} from "../lib/export.ts";
import { fishingRegions } from "../lib/fishing-regions.ts";
import { fishingSpots } from "../lib/fishing-spots.ts";
import {
  fishingSpotFrCounts,
  fishingSpotsFr,
  franceSpotKindLabel,
} from "../lib/fishing-spots-fr.ts";
import { logDescription, safeWebsiteUrl, websiteHost } from "../lib/format.ts";
import { cleanCaption, fillCaption } from "../lib/caption.ts";
import { isFiniteLatLng, usableLatLng } from "../lib/coords.ts";
import { captionPreview, parseCapturedAt, prepareCatchImage } from "../lib/images.ts";
import { MAX_DIRECT_UPLOAD_BYTES, MAX_EDGE, MAX_UPLOAD_BYTES } from "../lib/limits.ts";
import {
  publicCatchLogTag,
  publicListingMembershipChanged,
  publicLogPageTag,
} from "../lib/public-catch-log.ts";
import {
  filterCspReportPayload,
  isCspReportContentType,
  isOnsleekCspViolation,
} from "../lib/csp-report.ts";
import {
  applyReadableDarkStyle,
  mapAttribution,
  rasterTileUrl,
  vectorStyleUrl,
} from "../lib/map-base-layer.ts";
import {
  CSP_REPORT_PATH,
  clerkFrontendApiOrigin,
  securityHeaders,
  sentrySecurityReport,
} from "../lib/security-headers.ts";
import { cleanPlaceName, cleanWebsiteUrl } from "../lib/validators.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const file = resolve(root, `${specifier.slice(2)}.ts`);
      return nextResolve(pathToFileURL(file).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const saved = {
  VERCEL_ENV: process.env.VERCEL_ENV,
  VERCEL_GIT_COMMIT_REF: process.env.VERCEL_GIT_COMMIT_REF,
  DATA_BRANCH_KEY: process.env.DATA_BRANCH_KEY,
};

function restoreEnv() {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

try {
  assert.equal(sanitizeSegment("../etc"), "etc");
  assert.equal(sanitizeSegment("Feature/Name"), "feature-name");

  process.env.VERCEL_ENV = "production";
  process.env.DATA_BRANCH_KEY = "development/sneaky";
  assert.equal(getBranchKey(), "production");

  process.env.VERCEL_ENV = "preview";
  delete process.env.DATA_BRANCH_KEY;
  process.env.VERCEL_GIT_COMMIT_REF = "Feature/My Branch";
  assert.equal(getBranchKey(), "preview/feature-my-branch");

  process.env.VERCEL_ENV = "development";
  process.env.DATA_BRANCH_KEY = "production";
  const blocked = getBranchKey();
  assert.notEqual(blocked, "production");
  assert.equal(blocked.startsWith("development/"), true);

  process.env.DATA_BRANCH_KEY = "development/my-feature";
  assert.equal(getBranchKey(), "development/my-feature");
} finally {
  restoreEnv();
}

const wide = await sharp({
  create: { width: 3000, height: 1600, channels: 3, background: "#336699" },
}).jpeg().toBuffer();
const prepared = await prepareCatchImage(wide);
const meta = await sharp(prepared.buffer).metadata();
assert.equal(meta.format, "webp");
assert.equal(meta.width, MAX_EDGE);
assert.equal(prepared.latitude, null);
assert.ok(prepared.buffer.length < wide.length);

const small = await sharp({
  create: { width: 800, height: 600, channels: 3, background: "#224433" },
}).png().toBuffer();
const kept = await sharp((await prepareCatchImage(small)).buffer).metadata();
assert.equal(kept.width, 800);
assert.equal(kept.height, 600);

await assert.rejects(() => prepareCatchImage(Buffer.from("not a photograph")));

const captioned = await sharp(await captionPreview(wide)).metadata();
assert.equal(captioned.format, "webp");
assert.equal(captioned.width, 768);
const tiny = await sharp({
  create: { width: 400, height: 300, channels: 3, background: "#112233" },
}).jpeg().toBuffer();
const tinyCaption = await sharp(await captionPreview(tiny)).metadata();
assert.equal(tinyCaption.width, 400);
assert.equal(tinyCaption.height, 300);
await assert.rejects(() => captionPreview(Buffer.from("not a photograph")));

assert.ok(MAX_DIRECT_UPLOAD_BYTES < 4_500_000);
assert.ok(MAX_DIRECT_UPLOAD_BYTES < MAX_UPLOAD_BYTES);
const { needsShrink } = await import("../lib/shrink-photograph.ts");
assert.equal(needsShrink({ size: MAX_DIRECT_UPLOAD_BYTES } as File), false);
assert.equal(needsShrink({ size: MAX_DIRECT_UPLOAD_BYTES + 1 } as File), true);
assert.equal(parseCapturedAt("2025-12-28T11:52:16.000Z")?.toISOString(), "2025-12-28T11:52:16.000Z");
assert.equal(parseCapturedAt("not a date"), null);

assert.deepEqual(cleanCaption({ title: '  "Mirror   carp"  ', description: "  Line one\nLine two  " }), {
  title: "Mirror carp",
  description: "Line one\nLine two",
});
assert.equal(cleanCaption({ title: "a".repeat(200), description: "  " }).title.length, 120);
assert.equal(cleanCaption({ title: "  ", description: "   " }).description, "");
assert.deepEqual(
  fillCaption(
    { title: "Kept", description: "" },
    { title: "Suggested", description: "A fish on the mat." },
    { title: true, description: false },
  ),
  { title: "Kept", description: "A fish on the mat." },
);
assert.deepEqual(
  fillCaption(
    { title: "Old suggestion", description: "Old note" },
    { title: "", description: "" },
    { title: false, description: false },
  ),
  { title: "", description: "" },
);

const { logListStats } = await import("../lib/log-list.ts");
const listing = drizzle(neon("postgres://user:pass@localhost/db"))
  .select({ id: catchLogs.id, ...logListStats("preview/example") })
  .from(catchLogs)
  .toSQL().sql;
assert.equal(listing.includes(`"catches"."log_id" = "catch_logs"."id"`), true);
assert.equal(listing.includes(`log_id = "id"`), false);
assert.equal(
  listing.includes(`order by "catches"."created_at" asc, "catches"."id" asc limit 1`),
  true,
);
assert.equal(
  listing.includes(`"catches"."id" = "catch_logs"."cover_catch_id"`),
  true,
);
assert.equal(listing.includes("coalesce("), true);
assert.equal(listing.split(`"catches"."log_id" = "catch_logs"."id"`).length - 1, 4);

const exportedAt = new Date("2026-03-12T10:00:00.000Z");
const sampleLog = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Spring Ten",
  placeName: "Magpie Lake",
  websiteUrl: "https://example.com/waters",
  visibility: "private" as const,
  ownerLabel: "Baz",
  createdAt: new Date("2026-03-01T09:00:00.000Z"),
  updatedAt: new Date("2026-03-11T18:00:00.000Z"),
};
const sample = buildLogExport(
  sampleLog,
  [
    {
      id: "22222222-2222-4222-8222-222222222222",
      title: 'Mirror, "big"',
      description: "Line one\nLine two",
      latitude: 51.5,
      longitude: -0.1,
      capturedAt: new Date("2026-03-10T07:30:00.000Z"),
      createdAt: new Date("2026-03-10T08:00:00.000Z"),
      updatedAt: new Date("2026-03-10T08:00:00.000Z"),
    },
  ],
  exportedAt,
);

assert.equal(sample.photographs[0]?.imagePath, "/media/22222222-2222-4222-8222-222222222222");
assert.equal(exportFilename("Spring Ten!", "json", exportedAt), "spring-ten-2026-03-12.json");
assert.equal(parseExportFormat("csv"), "csv");
assert.equal(parseExportFormat(null), "json");

const json = JSON.parse(logExportToJson(sample));
assert.equal(json.log.name, "Spring Ten");
assert.equal(json.log.placeName, "Magpie Lake");
assert.equal(json.log.websiteUrl, "https://example.com/waters");
assert.equal(json.photographs.length, 1);

const csv = logExportToCsv(sample);
assert.match(csv, /^photograph_id,/);
assert.match(csv, /log_place_name,log_website_url/);
assert.match(csv, /"Mirror, ""big"""/);
assert.match(csv, /"Line one\nLine two"/);
const emptyCsv = logExportToCsv(buildLogExport(sampleLog, [], exportedAt));
assert.equal(emptyCsv.split("\n")[0], csv.split("\n")[0]);
assert.match(
  emptyCsv,
  /,Spring Ten,Magpie Lake,https:\/\/example.com\/waters,private,Baz,2026-03-12T10:00:00.000Z\n$/,
);

const place = cleanPlaceName("  Magpie   Lake  ");
assert.equal("error" in place, false);
if (!("error" in place)) assert.equal(place.placeName, "Magpie Lake");
assert.deepEqual(cleanPlaceName("   "), { placeName: null });
assert.equal("error" in cleanPlaceName("a".repeat(121)), true);

const bare = cleanWebsiteUrl("example.com/waters");
assert.equal("error" in bare, false);
if (!("error" in bare)) assert.equal(bare.websiteUrl, "https://example.com/waters");
const https = cleanWebsiteUrl("https://www.Example.com");
assert.equal("error" in https, false);
if (!("error" in https)) assert.equal(https.websiteUrl, "https://www.example.com");
assert.deepEqual(cleanWebsiteUrl("  "), { websiteUrl: null });
assert.equal("error" in cleanWebsiteUrl("javascript:alert(1)"), true);
assert.equal("error" in cleanWebsiteUrl("https://user:pass@example.com"), true);
assert.equal("error" in cleanWebsiteUrl("ftp://example.com/lake"), true);
assert.equal("error" in cleanWebsiteUrl("not a website"), true);
assert.equal(safeWebsiteUrl("javascript:alert(1)"), null);
assert.equal(safeWebsiteUrl("https://example.com/waters"), "https://example.com/waters");
assert.equal(websiteHost("https://www.example.com/waters"), "example.com");
assert.equal(
  logDescription("Spring Ten", "Magpie Lake", "A shared catch log on Hooked Here."),
  "Spring Ten at Magpie Lake. A shared catch log on Hooked Here.",
);
assert.equal(
  logDescription("Spring Ten", null, "A shared catch log on Hooked Here."),
  "Spring Ten. A shared catch log on Hooked Here.",
);

assert.equal(publicCatchLogTag("production"), "public-catch-log-production");
assert.equal(
  publicCatchLogTag("preview/feature-my-branch"),
  "public-catch-log-preview-feature-my-branch",
);
assert.equal(
  publicLogPageTag("production", "11111111-1111-4111-8111-111111111111"),
  "public-catch-log-production-log-11111111-1111-4111-8111-111111111111",
);
assert.equal(
  publicLogPageTag("preview/feature-my-branch", "11111111-1111-4111-8111-111111111111"),
  "public-catch-log-preview-feature-my-branch-log-11111111-1111-4111-8111-111111111111",
);
assert.equal(publicListingMembershipChanged("private", "public"), true);
assert.equal(publicListingMembershipChanged("public", "private"), true);
assert.equal(publicListingMembershipChanged("public", "public"), false);
assert.equal(publicListingMembershipChanged("private", "private"), false);
assert.equal(publicListingMembershipChanged("public", null), true);
assert.equal(publicListingMembershipChanged("private", null), false);
assert.equal(publicListingMembershipChanged(undefined, "private"), false);

const clerkHost = "bright-pike-12.clerk.accounts.dev";
const clerkKey = `pk_test_${Buffer.from(`${clerkHost}$`).toString("base64").replace(/=+$/, "")}`;
assert.equal(clerkFrontendApiOrigin(clerkKey), `https://${clerkHost}`);
assert.equal(clerkFrontendApiOrigin("pk_test_not-valid"), null);
assert.equal(clerkFrontendApiOrigin("pk_live_@@@"), null);
assert.equal(clerkFrontendApiOrigin(undefined), null);

const dsn = "https://publickey@o123.ingest.de.sentry.io/456";
const report = sentrySecurityReport(dsn, { environment: "production", release: "abc123" });
assert.equal(
  report?.url,
  "https://o123.ingest.de.sentry.io/api/456/security/?sentry_key=publickey&sentry_environment=production&sentry_release=abc123",
);
assert.equal(report?.origin, "https://o123.ingest.de.sentry.io");
assert.equal(sentrySecurityReport("http://publickey@o123.ingest.sentry.io/456"), null);
assert.equal(sentrySecurityReport("https://publickey@o123.ingest.sentry.io/not-a-project"), null);
assert.equal(sentrySecurityReport("https://bad key@o123.ingest.sentry.io/456"), null);
assert.equal(
  sentrySecurityReport(dsn, { environment: "preview/branch", release: "None" })?.url,
  "https://o123.ingest.de.sentry.io/api/456/security/?sentry_key=publickey",
);

function directive(policy: string, name: string) {
  const part = policy.split("; ").find((item) => item === name || item.startsWith(`${name} `));
  assert.ok(part, name);
  return part.slice(name.length).trim().split(/\s+/).filter(Boolean);
}

const production = securityHeaders({
  nodeEnv: "production",
  vercelEnv: "production",
  sentryDsn: dsn,
  clerkPublishableKey: clerkKey,
  release: "abc123",
});
const policy = production.find((header) => header.key === "Content-Security-Policy")?.value ?? "";
assert.equal(production.some((header) => header.key === "Content-Security-Policy-Report-Only"), false);
assert.equal(directive(policy, "script-src").includes("'unsafe-eval'"), false);
assert.equal(directive(policy, "script-src").includes("https:"), false);
assert.equal(directive(policy, "script-src").includes("http:"), false);
assert.ok(directive(policy, "script-src").includes(`https://${clerkHost}`));
assert.ok(directive(policy, "script-src").includes("'unsafe-inline'"));
assert.deepEqual(directive(policy, "script-src-attr"), ["'none'"]);
assert.ok(directive(policy, "connect-src").includes("https://tiles.openfreemap.org"));
assert.ok(directive(policy, "connect-src").includes("https://*.protect.clerk.com:*"));
assert.ok(directive(policy, "connect-src").includes("https://o123.ingest.de.sentry.io"));
assert.ok(directive(policy, "img-src").includes("https://tiles.openfreemap.org"));
assert.ok(directive(policy, "img-src").includes("https://tile.openstreetmap.org"));
assert.ok(directive(policy, "worker-src").includes("blob:"));
assert.equal(directive(policy, "frame-ancestors").join(" "), "'none'");
assert.equal(directive(policy, "object-src").join(" "), "'none'");
assert.equal(directive(policy, "script-src").includes("https://vercel.live"), false);
assert.ok(policy.includes("upgrade-insecure-requests"));
assert.ok(policy.includes(`report-uri ${CSP_REPORT_PATH}`));
assert.equal(policy.includes("sentry_key"), false);
assert.ok(policy.endsWith("report-to csp-endpoint"));
assert.equal(
  production.find((header) => header.key === "Reporting-Endpoints")?.value,
  `csp-endpoint="${CSP_REPORT_PATH}"`,
);
assert.equal(
  production.find((header) => header.key === "Report-To")?.value.includes(`"url":"${CSP_REPORT_PATH}"`),
  true,
);
assert.equal(production.find((header) => header.key === "X-Frame-Options")?.value, "DENY");
assert.equal(production.find((header) => header.key === "X-Content-Type-Options")?.value, "nosniff");
assert.equal(
  production.find((header) => header.key === "Referrer-Policy")?.value,
  "strict-origin-when-cross-origin",
);
assert.equal(
  production.find((header) => header.key === "Strict-Transport-Security")?.value,
  "max-age=63072000; includeSubDomains; preload",
);
assert.match(
  production.find((header) => header.key === "Permissions-Policy")?.value ?? "",
  /camera=\(\).*microphone=\(\).*geolocation=\(\).*browsing-topics=\(\)/,
);
assert.equal(
  production.find((header) => header.key === "Cross-Origin-Resource-Policy")?.value,
  "same-origin",
);
for (const header of production) assert.equal(/[\r\n]/.test(header.value), false);

const development = securityHeaders({ nodeEnv: "development", sentryDsn: dsn, clerkPublishableKey: clerkKey });
const devPolicy = development.find((header) => header.key === "Content-Security-Policy")?.value ?? "";
assert.ok(directive(devPolicy, "script-src").includes("'unsafe-eval'"));
assert.ok(directive(devPolicy, "script-src").includes("https://va.vercel-scripts.com"));
assert.equal(devPolicy.includes("upgrade-insecure-requests"), false);
assert.equal(
  development.some((header) => header.key === "Strict-Transport-Security"),
  false,
);

const preview = securityHeaders({ nodeEnv: "production", vercelEnv: "preview", clerkPublishableKey: clerkKey });
const previewPolicy = preview.find((header) => header.key === "Content-Security-Policy")?.value ?? "";
assert.ok(directive(previewPolicy, "script-src").includes("https://vercel.live"));
assert.ok(directive(previewPolicy, "connect-src").includes("wss://ws-us3.pusher.com"));
assert.ok(directive(previewPolicy, "font-src").includes("https://assets.vercel.com"));
assert.ok(previewPolicy.includes("upgrade-insecure-requests"));
assert.equal(previewPolicy.includes("report-uri"), false);
assert.equal(preview.some((header) => header.key === "Report-To"), false);

const poisoned = securityHeaders({
  nodeEnv: "production",
  sentryDsn: "https://publickey@o123.ingest.sentry.io/456\r\nX-Evil: 1",
});
assert.equal(poisoned.some((header) => header.key === "Report-To"), false);

assert.equal(isCspReportContentType("application/csp-report"), true);
assert.equal(isCspReportContentType("application/reports+json; charset=utf-8"), true);
assert.equal(isCspReportContentType("application/json"), false);
assert.equal(
  isOnsleekCspViolation({
    blockedUri: "https://api.onsleek.ai/v1/allowlist-websites",
    effectiveDirective: "connect-src",
  }),
  true,
);
assert.equal(
  isOnsleekCspViolation({
    blockedUri: "https://api.onsleek.ai/v1/shopify-detection-rules",
    effectiveDirective: "connect-src",
  }),
  true,
);
assert.equal(isOnsleekCspViolation({ blockedUri: "data", effectiveDirective: "font-src" }), true);
assert.equal(isOnsleekCspViolation({ blockedUri: "data:font/woff2;base64,AA", effectiveDirective: "font-src 'self'" }), true);
assert.equal(isOnsleekCspViolation({ blockedUri: "data", effectiveDirective: "script-src" }), false);
assert.equal(isOnsleekCspViolation({ blockedUri: "data", effectiveDirective: "" }), false);
assert.equal(
  isOnsleekCspViolation({ blockedUri: "https://tiles.openfreemap.org/planet", effectiveDirective: "connect-src" }),
  false,
);
assert.equal(isOnsleekCspViolation({ blockedUri: "https://onsleek.ai.evil.com/v1", effectiveDirective: "connect-src" }), false);
assert.equal(isOnsleekCspViolation({ blockedUri: "https://notonsleek.ai/", effectiveDirective: "connect-src" }), false);

const onsleekLegacy = {
  "csp-report": {
    "blocked-uri": "https://api.onsleek.ai/v1/allowlist-websites",
    "effective-directive": "connect-src",
  },
};
assert.equal(filterCspReportPayload(onsleekLegacy).action, "drop");
const fontLegacy = {
  "csp-report": { "blocked-uri": "data", "violated-directive": "font-src 'self'" },
};
assert.equal(filterCspReportPayload(fontLegacy).action, "drop");
const realLegacy = {
  "csp-report": {
    "blocked-uri": "https://example.com/app.js",
    "effective-directive": "script-src",
  },
};
const forwardedLegacy = filterCspReportPayload(realLegacy);
assert.equal(forwardedLegacy.action, "forward");
if (forwardedLegacy.action === "forward") {
  assert.equal(forwardedLegacy.contentType, "application/csp-report");
  assert.equal(forwardedLegacy.body.includes("example.com"), true);
}
const mixed = filterCspReportPayload([
  {
    type: "csp-violation",
    body: { blockedURL: "https://api.onsleek.ai/v1/shopify-detection-rules", effectiveDirective: "connect-src" },
  },
  {
    type: "csp-violation",
    body: { blockedURL: "data", effectiveDirective: "font-src" },
  },
  {
    type: "csp-violation",
    body: { blockedURL: "https://example.com/style.css", effectiveDirective: "style-src" },
  },
  { type: "deprecation", body: { id: "ignore-me" } },
]);
assert.equal(mixed.action, "forward");
if (mixed.action === "forward") {
  assert.equal(mixed.contentType, "application/reports+json");
  assert.equal(mixed.body.includes("onsleek"), false);
  assert.equal(mixed.body.includes("example.com/style.css"), true);
  assert.equal(mixed.body.includes("ignore-me"), false);
}
assert.equal(filterCspReportPayload([{ type: "csp-violation", body: { blockedURL: "data", effectiveDirective: "font-src" } }]).action, "drop");
assert.equal(filterCspReportPayload({ nope: true }).action, "drop");

assert.equal(isFiniteLatLng(51.5, -0.12), true);
assert.equal(isFiniteLatLng(Number.NaN, Number.NaN), false);
assert.equal(isFiniteLatLng(Number.POSITIVE_INFINITY, 0), false);
assert.equal(isFiniteLatLng(51.5, Number.NaN), false);
assert.equal(usableLatLng(51.5, -0.12)?.latitude, 51.5);
assert.equal(usableLatLng(Number.NaN, Number.NaN), null);
assert.equal(usableLatLng(null, null), null);
assert.equal(usableLatLng(91, 0), null);
assert.equal(usableLatLng(0, 181), null);

assert.equal(fishingRegions.find((region) => region.code === "UK")?.href, "/spots/uk");
assert.equal(fishingRegions.find((region) => region.code === "FR")?.href, "/spots/fr");

const spotIds = new Set(fishingSpots.map((spot) => spot.id));
assert.equal(spotIds.size, fishingSpots.length);
assert.equal(fishingSpots.length, 190);
assert.equal(fishingSpots.filter((spot) => spot.kind === "reservoir").length, 1);
assert.equal(fishingSpots.filter((spot) => spot.name === "Staveley Lakes").length, 1);
for (const spot of fishingSpots) {
  assert.ok(spot.name.trim().length > 0);
  assert.equal(spot.id, spot.id.trim());
  assert.ok(spot.latitude >= 49 && spot.latitude <= 61);
  assert.ok(spot.longitude >= -8 && spot.longitude <= 2);
  if (spot.websiteUrl) assert.equal(safeWebsiteUrl(spot.websiteUrl), spot.websiteUrl);
}
const southfield = fishingSpots.find((spot) => spot.id === "southfield-reservoir");
assert.equal(southfield?.kind, "reservoir");
assert.equal(southfield?.note, "DN14 9AB");
assert.equal(southfield?.websiteUrl, "https://ddaa.co.uk/southfield-resevoirs/");

const frIds = new Set(fishingSpotsFr.map((spot) => spot.id));
assert.equal(frIds.size, fishingSpotsFr.length);
assert.equal(fishingSpotsFr.length, 83);
assert.equal(fishingSpotFrCounts().private, 28);
assert.equal(fishingSpotFrCounts().public, 30);
assert.equal(fishingSpotFrCounts().federal, 10);
assert.equal(fishingSpotFrCounts()["trout-park"], 6);
assert.equal(fishingSpotFrCounts().night, 9);
for (const spot of fishingSpotsFr) {
  assert.ok(spot.name.trim().length > 0);
  assert.equal(spot.id, spot.id.trim());
  assert.ok(spot.latitude >= 41 && spot.latitude <= 52);
  assert.ok(spot.longitude >= -5.5 && spot.longitude <= 10);
  if (spot.websiteUrl) assert.equal(safeWebsiteUrl(spot.websiteUrl), spot.websiteUrl);
}
assert.equal(franceSpotKindLabel("private"), "Private");

const { honeypotFilled, readSpotSubmission, spotSlug } = await import(
  "../lib/fishing-spot-submit.ts"
);
const { worldCountry, worldCountries } = await import("../lib/world-countries.ts");
assert.equal(worldCountry("ie")?.name, "Ireland");
assert.equal(worldCountry("UK")?.iso3, "GBR");
assert.ok(worldCountries.length > 150);
assert.equal(worldCountry("ZZ"), null);
assert.equal(spotSlug("Lac d'Annecy"), "lac-d-annecy");
assert.equal(spotSlug("  "), "place");

const ukForm = new FormData();
ukForm.set("name", "Willow Pool");
ukForm.set("kind", "fishery");
ukForm.set("latitude", "53.1");
ukForm.set("longitude", "-1.2");
ukForm.set("note", "DE1 1AA");
ukForm.set("websiteUrl", "willow.example");
const ukSpot = readSpotSubmission("UK", ukForm);
assert.equal("error" in ukSpot, false);
if (!("error" in ukSpot)) {
  assert.equal(ukSpot.kind, "fishery");
  assert.equal(ukSpot.websiteUrl, "https://willow.example");
}

const farUk = new FormData();
farUk.set("name", "Too far");
farUk.set("kind", "fishery");
farUk.set("latitude", "45.8");
farUk.set("longitude", "6.1");
assert.equal("error" in readSpotSubmission("UK", farUk), true);

const badKind = new FormData();
badKind.set("name", "Night lake");
badKind.set("kind", "night");
badKind.set("latitude", "53.1");
badKind.set("longitude", "-1.2");
assert.equal("error" in readSpotSubmission("UK", badKind), true);

const trap = new FormData();
trap.set("company", "Acme");
assert.equal(honeypotFilled(trap), true);
assert.equal(honeypotFilled(new FormData()), false);

assert.equal(vectorStyleUrl("light"), "https://tiles.openfreemap.org/styles/liberty");
assert.equal(vectorStyleUrl("dark"), "https://tiles.openfreemap.org/styles/dark");
assert.equal(typeof applyReadableDarkStyle, "function");
assert.ok(rasterTileUrl("light").includes("tile.openstreetmap.org"));
assert.ok(mapAttribution("vector").includes("OpenFreeMap"));
assert.ok(mapAttribution("raster").includes("openstreetmap.org/copyright"));
assert.equal(mapAttribution("raster").includes("OpenFreeMap"), false);

console.log(
  "branch keys, image resize, caption, listing cover, log export, security headers, public listing, and fishing spots ok",
);
