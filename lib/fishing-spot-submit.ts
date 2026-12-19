import { isCountryCode } from "@/lib/fishing-country-submit";
import { cleanOptionalText, cleanWebsiteUrl } from "@/lib/validators";

export type FishingSpotCountry = string;

export const UK_SPOT_KINDS = ["fishery", "reservoir"] as const;
export const FR_SPOT_KINDS = ["public", "private", "federal", "trout-park", "night"] as const;
export const OTHER_SPOT_KINDS = ["fishery", "reservoir", "public", "private"] as const;

export type UkSpotKind = (typeof UK_SPOT_KINDS)[number];
export type FranceSpotKind = (typeof FR_SPOT_KINDS)[number];
export type OtherSpotKind = (typeof OTHER_SPOT_KINDS)[number];
export type SubmittedSpotKind = UkSpotKind | FranceSpotKind | OtherSpotKind;

export const SPOT_SUBMIT_DAILY_LIMIT = 8;
export const SPOT_NAME_MAX = 120;
export const SPOT_NOTE_MAX = 240;

const countryBounds = {
  UK: { minLat: 49, maxLat: 61, minLng: -8, maxLng: 2 },
  FR: { minLat: 41, maxLat: 52, minLng: -5.5, maxLng: 10 },
} as const;

const worldBounds = { minLat: -90, maxLat: 90, minLng: -180, maxLng: 180 };

export type SpotSubmission = {
  name: string;
  kind: SubmittedSpotKind;
  latitude: number;
  longitude: number;
  note: string | null;
  websiteUrl: string | null;
};

export function isFishingSpotCountry(value: string): value is FishingSpotCountry {
  return isCountryCode(value);
}

export function kindsForCountry(country: FishingSpotCountry) {
  if (country === "UK") return UK_SPOT_KINDS;
  if (country === "FR") return FR_SPOT_KINDS;
  return OTHER_SPOT_KINDS;
}

export function spotKindLabel(kind: string) {
  if (kind === "fishery") return "Fishery";
  if (kind === "reservoir") return "Reservoir";
  if (kind === "public") return "Public";
  if (kind === "private") return "Private";
  if (kind === "federal") return "Federal";
  if (kind === "trout-park") return "Trout park";
  if (kind === "night") return "Night";
  return kind;
}

export function spotSlug(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "place";
}

function roundCoord(value: number) {
  return Math.round(value * 1e6) / 1e6;
}

function parseCoord(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const number = Number(raw);
  if (!Number.isFinite(number)) return null;
  return roundCoord(number);
}

function cleanSpotName(value: FormDataEntryValue | null): { error: string } | { name: string } {
  const name = String(value ?? "").trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > SPOT_NAME_MAX) {
    return { error: `Give the place a name, from 2 to ${SPOT_NAME_MAX} characters.` };
  }
  return { name };
}

function cleanSpotKind(
  country: FishingSpotCountry,
  value: FormDataEntryValue | null,
  allowedKinds?: readonly string[],
): { error: string } | { kind: SubmittedSpotKind } {
  const kind = String(value ?? "").trim();
  const allowed = allowedKinds ?? (kindsForCountry(country) as readonly string[]);
  if (!allowed.includes(kind)) {
    return { error: "Choose a pin type for this country." };
  }
  return { kind: kind as SubmittedSpotKind };
}

export function honeypotFilled(formData: FormData) {
  return String(formData.get("company") ?? "").trim().length > 0;
}

export function readSpotSubmission(
  country: FishingSpotCountry,
  formData: FormData,
  allowedKinds?: readonly string[],
): { error: string } | SpotSubmission {
  const named = cleanSpotName(formData.get("name"));
  if ("error" in named) return named;

  const kind = cleanSpotKind(country, formData.get("kind"), allowedKinds);
  if ("error" in kind) return kind;

  const latitude = parseCoord(formData.get("latitude"));
  const longitude = parseCoord(formData.get("longitude"));
  if (latitude == null || longitude == null) {
    return { error: "The pin needs both a latitude and a longitude." };
  }

  const bounds = country === "UK" || country === "FR" ? countryBounds[country] : worldBounds;
  if (
    latitude < bounds.minLat ||
    latitude > bounds.maxLat ||
    longitude < bounds.minLng ||
    longitude > bounds.maxLng
  ) {
    return {
      error:
        country === "UK"
          ? "The pin needs to sit in the United Kingdom."
          : country === "FR"
            ? "The pin needs to sit in France."
            : "The pin needs a latitude and longitude on the map.",
    };
  }

  const note = cleanOptionalText(formData.get("note"), SPOT_NOTE_MAX, "The note");
  if ("error" in note) return note;

  const website = cleanWebsiteUrl(formData.get("websiteUrl"));
  if ("error" in website) return website;

  return {
    name: named.name,
    kind: kind.kind,
    latitude,
    longitude,
    note: note.text,
    websiteUrl: website.websiteUrl,
  };
}
