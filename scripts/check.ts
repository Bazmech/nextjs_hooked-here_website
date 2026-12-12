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
import { prepareCatchImage } from "../lib/images.ts";
import { MAX_EDGE } from "../lib/limits.ts";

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
assert.equal(listing.split(`"catches"."log_id" = "catch_logs"."id"`).length - 1, 3);

const exportedAt = new Date("2026-03-12T10:00:00.000Z");
const sampleLog = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Spring Ten",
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
assert.equal(json.photographs.length, 1);

const csv = logExportToCsv(sample);
assert.match(csv, /^photograph_id,/);
assert.match(csv, /"Mirror, ""big"""/);
assert.match(csv, /"Line one\nLine two"/);
const emptyCsv = logExportToCsv(buildLogExport(sampleLog, [], exportedAt));
assert.equal(emptyCsv.split("\n")[0], csv.split("\n")[0]);
assert.match(emptyCsv, /,Spring Ten,private,Baz,2026-03-12T10:00:00.000Z\n$/);

console.log("branch keys, image resize, listing cover, and log export ok");
