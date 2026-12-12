import assert from "node:assert/strict";
import sharp from "sharp";
import { getBranchKey, sanitizeSegment } from "../lib/branch.ts";
import { prepareCatchImage } from "../lib/images.ts";
import { MAX_EDGE } from "../lib/limits.ts";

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

console.log("branch keys and image resize ok");
