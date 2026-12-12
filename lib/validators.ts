export type LocationResult =
  | { error: string }
  | { latitude: number | null; longitude: number | null };

function roundCoord(value: number) {
  return Math.round(value * 1e6) / 1e6;
}

function parseCoord(value: FormDataEntryValue | null, limit: number) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const number = Number(raw);
  if (!Number.isFinite(number) || number < -limit || number > limit) return null;
  return roundCoord(number);
}

export function cleanName(
  value: FormDataEntryValue | null,
): { error: string } | { name: string } {
  const name = String(value ?? "").trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 80) {
    return { error: "Give the log a name, up to 80 characters." };
  }
  return { name };
}

export function cleanOptionalText(
  value: FormDataEntryValue | null,
  max: number,
  label: string,
): { error: string } | { text: string | null } {
  const text = String(value ?? "").trim();
  if (!text) return { text: null as string | null };
  if (text.length > max) {
    return { error: `${label} needs to be ${max} characters or fewer.` };
  }
  return { text };
}

export function cleanPlaceName(
  value: FormDataEntryValue | null,
): { error: string } | { placeName: string | null } {
  const placeName = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!placeName) return { placeName: null };
  if (placeName.length > 120) {
    return { error: "The fishery or place name needs to be 120 characters or fewer." };
  }
  return { placeName };
}

export function cleanWebsiteUrl(
  value: FormDataEntryValue | null,
): { error: string } | { websiteUrl: string | null } {
  const raw = String(value ?? "").trim();
  if (!raw) return { websiteUrl: null };
  if (raw.length > 500) {
    return { error: "The website link needs to be 500 characters or fewer." };
  }

  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return { error: "Enter a website address, like https://example.com." };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { error: "The website link needs to start with http:// or https://." };
  }
  if (parsed.username || parsed.password) {
    return { error: "The website link cannot include a username or password." };
  }
  if (!parsed.hostname.includes(".")) {
    return { error: "Enter a website address, like https://example.com." };
  }

  const websiteUrl =
    parsed.pathname === "/" && !parsed.search && !parsed.hash ? parsed.origin : parsed.href;
  if (websiteUrl.length > 500) {
    return { error: "The website link needs to be 500 characters or fewer." };
  }
  return { websiteUrl };
}

export function cleanVisibility(
  value: FormDataEntryValue | null,
): { error: string } | { visibility: "private" | "public" } {
  const visibility = String(value ?? "private");
  if (visibility !== "private" && visibility !== "public") {
    return { error: "Choose private or public." };
  }
  return { visibility };
}

export function readLocation(
  formData: FormData,
  exif: { latitude: number | null; longitude: number | null },
): LocationResult {
  const pin = String(formData.get("pin") ?? "auto");
  if (pin === "off") return { latitude: null, longitude: null };

  if (pin === "on") {
    const latitude = parseCoord(formData.get("latitude"), 90);
    const longitude = parseCoord(formData.get("longitude"), 180);
    if (latitude == null || longitude == null) {
      return { error: "The pin needs both a latitude and a longitude." };
    }
    return { latitude, longitude };
  }

  if (exif.latitude == null || exif.longitude == null) {
    return { latitude: null, longitude: null };
  }
  const latitude = parseCoord(String(exif.latitude), 90);
  const longitude = parseCoord(String(exif.longitude), 180);
  if (latitude == null || longitude == null) {
    return { latitude: null, longitude: null };
  }
  return { latitude, longitude };
}
