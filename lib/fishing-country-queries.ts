import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { fishingCountries, fishingCountryKinds } from "@/db/schema";
import { countryHref } from "@/lib/fishing-regions";
import { withDb } from "@/lib/db";
import { OTHER_SPOT_KINDS, spotKindLabel } from "@/lib/fishing-spot-submit";

export type FishingCountryKind = {
  kind: string;
  label: string;
};

export type FishingCountry = {
  code: string;
  name: string;
  iso3: string;
  description: string;
  searchPlaceholder: string;
  href: string;
  kinds: FishingCountryKind[];
};

function defaultKinds(): FishingCountryKind[] {
  return OTHER_SPOT_KINDS.map((kind) => ({ kind, label: spotKindLabel(kind) }));
}

function toCountry(
  row: {
    code: string;
    name: string;
    iso3: string;
    description: string;
    searchPlaceholder: string;
  },
  kinds: FishingCountryKind[],
): FishingCountry {
  return {
    code: row.code,
    name: row.name,
    iso3: row.iso3,
    description: row.description || `A map of fishing places in ${row.name}.`,
    searchPlaceholder: row.searchPlaceholder || "Search by name",
    href: countryHref(row.code),
    kinds: kinds.length > 0 ? kinds : defaultKinds(),
  };
}

async function kindsFor(country: string): Promise<FishingCountryKind[]> {
  return withDb(async (db) => {
    const rows = await db
      .select({
        kind: fishingCountryKinds.kind,
        label: fishingCountryKinds.label,
      })
      .from(fishingCountryKinds)
      .where(eq(fishingCountryKinds.country, country))
      .orderBy(asc(fishingCountryKinds.sortOrder), asc(fishingCountryKinds.label));
    return rows;
  });
}

export async function listFishingCountries(): Promise<FishingCountry[]> {
  return withDb(async (db) => {
    const rows = await db
      .select({
        code: fishingCountries.code,
        name: fishingCountries.name,
        iso3: fishingCountries.iso3,
        description: fishingCountries.description,
        searchPlaceholder: fishingCountries.searchPlaceholder,
      })
      .from(fishingCountries)
      .where(eq(fishingCountries.status, "approved"))
      .orderBy(asc(fishingCountries.sortOrder), asc(fishingCountries.name));

    const countries: FishingCountry[] = [];
    for (const row of rows) {
      countries.push(toCountry(row, await kindsFor(row.code)));
    }
    return countries;
  });
}

export async function getFishingCountry(code: string): Promise<FishingCountry | null> {
  return withDb(async (db) => {
    const rows = await db
      .select({
        code: fishingCountries.code,
        name: fishingCountries.name,
        iso3: fishingCountries.iso3,
        description: fishingCountries.description,
        searchPlaceholder: fishingCountries.searchPlaceholder,
      })
      .from(fishingCountries)
      .where(and(eq(fishingCountries.code, code), eq(fishingCountries.status, "approved")))
      .limit(1);
    if (!rows[0]) return null;
    return toCountry(rows[0], await kindsFor(rows[0].code));
  });
}

export async function listCountryKinds(country: string): Promise<FishingCountryKind[]> {
  const kinds = await kindsFor(country);
  return kinds.length > 0 ? kinds : defaultKinds();
}
