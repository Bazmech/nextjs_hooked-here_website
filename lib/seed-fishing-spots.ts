import "server-only";

import { and, eq, notInArray, sql } from "drizzle-orm";
import {
  fishingCountries,
  fishingCountryKinds,
  fishingSpots as fishingSpotsTable,
} from "@/db/schema";
import { getDb } from "@/lib/db";
import { fishingRegions } from "@/lib/fishing-regions";
import { fishingSpots } from "@/lib/fishing-spots";
import { fishingSpotsFr } from "@/lib/fishing-spots-fr";

const BATCH_SIZE = 80;

type SeedRow = {
  country: "UK" | "FR";
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  kind: string;
  note: string | null;
  websiteUrl: string | null;
  sortOrder: number;
  source: "seed";
  status: "approved";
};

function seedRows(): SeedRow[] {
  return [
    ...fishingSpots.map((spot, index) => ({
      country: "UK" as const,
      id: spot.id,
      name: spot.name,
      latitude: spot.latitude,
      longitude: spot.longitude,
      kind: spot.kind,
      note: spot.note,
      websiteUrl: spot.websiteUrl,
      sortOrder: index,
      source: "seed" as const,
      status: "approved" as const,
    })),
    ...fishingSpotsFr.map((spot, index) => ({
      country: "FR" as const,
      id: spot.id,
      name: spot.name,
      latitude: spot.latitude,
      longitude: spot.longitude,
      kind: spot.kind,
      note: spot.note,
      websiteUrl: spot.websiteUrl,
      sortOrder: index,
      source: "seed" as const,
      status: "approved" as const,
    })),
  ];
}

async function upsertBatch(rows: SeedRow[]) {
  if (rows.length === 0) return;
  const db = getDb();
  await db
    .insert(fishingSpotsTable)
    .values(rows)
    .onConflictDoUpdate({
      target: [fishingSpotsTable.country, fishingSpotsTable.id],
      set: {
        name: sql`excluded.name`,
        latitude: sql`excluded.latitude`,
        longitude: sql`excluded.longitude`,
        kind: sql`excluded.kind`,
        note: sql`excluded.note`,
        websiteUrl: sql`excluded.website_url`,
        sortOrder: sql`excluded.sort_order`,
        source: sql`excluded.source`,
        status: sql`excluded.status`,
      },
    });
}

async function dropMissing(country: "UK" | "FR", ids: string[]) {
  const db = getDb();
  const seedRowsOnly = and(
    eq(fishingSpotsTable.country, country),
    eq(fishingSpotsTable.source, "seed"),
  );
  if (ids.length === 0) {
    await db.delete(fishingSpotsTable).where(seedRowsOnly);
    return;
  }
  await db
    .delete(fishingSpotsTable)
    .where(and(seedRowsOnly, notInArray(fishingSpotsTable.id, ids)));
}

async function seedFishingCountries() {
  const db = getDb();
  await db
    .insert(fishingCountries)
    .values(
      fishingRegions.map((region, index) => ({
        code: region.code,
        name: region.name,
        iso3: region.iso3,
        description: region.description,
        searchPlaceholder: region.searchPlaceholder,
        sortOrder: index,
        source: "seed" as const,
        status: "approved" as const,
      })),
    )
    .onConflictDoUpdate({
      target: fishingCountries.code,
      set: {
        name: sql`excluded.name`,
        iso3: sql`excluded.iso3`,
        description: sql`excluded.description`,
        searchPlaceholder: sql`excluded.search_placeholder`,
        sortOrder: sql`excluded.sort_order`,
        source: sql`excluded.source`,
        status: sql`excluded.status`,
      },
    });

  for (const region of fishingRegions) {
    await db
      .insert(fishingCountryKinds)
      .values(
        region.kinds.map((kind, index) => ({
          country: region.code,
          kind: kind.kind,
          label: kind.label,
          sortOrder: index,
        })),
      )
      .onConflictDoUpdate({
        target: [fishingCountryKinds.country, fishingCountryKinds.kind],
        set: {
          label: sql`excluded.label`,
          sortOrder: sql`excluded.sort_order`,
        },
      });
  }
}

/** Keep the shared fishing-spot catalogue in step with the seed lists. */
export async function seedFishingSpots() {
  await seedFishingCountries();
  const rows = seedRows();
  for (let index = 0; index < rows.length; index += BATCH_SIZE) {
    await upsertBatch(rows.slice(index, index + BATCH_SIZE));
  }
  await dropMissing(
    "UK",
    fishingSpots.map((spot) => spot.id),
  );
  await dropMissing(
    "FR",
    fishingSpotsFr.map((spot) => spot.id),
  );
}
