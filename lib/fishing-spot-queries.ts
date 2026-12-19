import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { fishingSpots } from "@/db/schema";
import { withDb } from "@/lib/db";
import type { SpotListItem } from "@/lib/types";

export async function listFishingSpots(country: string): Promise<SpotListItem[]> {
  return withDb(async (db) => {
    const rows = await db
      .select({
        id: fishingSpots.id,
        name: fishingSpots.name,
        latitude: fishingSpots.latitude,
        longitude: fishingSpots.longitude,
        kind: fishingSpots.kind,
        note: fishingSpots.note,
        websiteUrl: fishingSpots.websiteUrl,
      })
      .from(fishingSpots)
      .where(and(eq(fishingSpots.country, country), eq(fishingSpots.status, "approved")))
      .orderBy(asc(fishingSpots.sortOrder), asc(fishingSpots.name));

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      latitude: row.latitude,
      longitude: row.longitude,
      kind: row.kind,
      note: row.note,
      websiteUrl: row.websiteUrl,
    }));
  });
}
