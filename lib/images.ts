import exifr from "exifr";
import sharp from "sharp";

export class PhotographError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PhotographError";
  }
}

const MAX_EDGE = 2048;
const CAPTION_EDGE = 768;
const TARGET_BYTES = 1_500_000;
const ALLOWED = new Set(["jpeg", "png", "webp", "gif", "heif", "avif", "tiff"]);

export type PreparedImage = {
  buffer: Buffer;
  contentType: "image/webp";
  latitude: number | null;
  longitude: number | null;
  capturedAt: Date | null;
};

export function parseCapturedAt(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

async function assertPhotograph(input: Buffer) {
  let metadata;
  try {
    metadata = await sharp(input, {
      limitInputPixels: 40_000_000,
      failOn: "error",
    }).metadata();
  } catch {
    throw new PhotographError("That file could not be read as a photograph. Try a JPEG, PNG, or WebP.");
  }

  if (!metadata.format || !ALLOWED.has(metadata.format)) {
    throw new PhotographError("Use a JPEG, PNG, WebP, GIF, AVIF, or HEIC photograph.");
  }
}

export async function captionPreview(input: Buffer): Promise<Buffer> {
  await assertPhotograph(input);
  try {
    return await sharp(input, { limitInputPixels: 40_000_000, failOn: "error" })
      .rotate()
      .resize({
        width: CAPTION_EDGE,
        height: CAPTION_EDGE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 70 })
      .toBuffer();
  } catch {
    throw new PhotographError("That file could not be read as a photograph. Try a JPEG, PNG, or WebP.");
  }
}

export async function prepareCatchImage(input: Buffer): Promise<PreparedImage> {
  const [gps, exif] = await Promise.all([
    exifr.gps(input).catch(() => null),
    exifr
      .parse(input, { pick: ["DateTimeOriginal", "CreateDate"] })
      .catch(() => null),
    assertPhotograph(input),
  ]);

  const resized = sharp(input, { limitInputPixels: 40_000_000, failOn: "error" })
    .rotate()
    .resize({
      width: MAX_EDGE,
      height: MAX_EDGE,
      fit: "inside",
      withoutEnlargement: true,
    });

  let quality = 82;
  let buffer = await resized.webp({ quality }).toBuffer();
  while (buffer.length > TARGET_BYTES && quality > 60) {
    quality -= 8;
    buffer = await sharp(buffer).webp({ quality }).toBuffer();
  }

  const capturedAt = parseCapturedAt(
    exif?.DateTimeOriginal ?? exif?.CreateDate ?? null,
  );

  return {
    buffer,
    contentType: "image/webp",
    latitude: typeof gps?.latitude === "number" ? gps.latitude : null,
    longitude: typeof gps?.longitude === "number" ? gps.longitude : null,
    capturedAt,
  };
}
