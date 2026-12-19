"use server";

import { and, eq, gte, sql } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { fishingCountries, fishingSpots } from "@/db/schema";
import { clerkConfigured } from "@/lib/clerk-config";
import { withDb } from "@/lib/db";
import { listCountryKinds } from "@/lib/fishing-country-queries";
import { normalizeCountryCode } from "@/lib/fishing-country-submit";
import {
  honeypotFilled,
  readSpotSubmission,
  SPOT_SUBMIT_DAILY_LIMIT,
  spotSlug,
  type FishingSpotCountry,
} from "@/lib/fishing-spot-submit";
import { reportError } from "@/lib/report";
import type { ActionState } from "@/lib/types";
import { worldCountry } from "@/lib/world-countries";

async function nextSpotId(country: FishingSpotCountry, name: string) {
  const base = spotSlug(name);
  return withDb(async (db) => {
    for (let suffix = 0; suffix < 50; suffix += 1) {
      const id = suffix === 0 ? base : `${base}-${suffix + 1}`;
      const existing = await db
        .select({ id: fishingSpots.id })
        .from(fishingSpots)
        .where(and(eq(fishingSpots.country, country), eq(fishingSpots.id, id)))
        .limit(1);
      if (existing.length === 0) return id;
    }
    return `${base}-${Date.now().toString(36)}`;
  });
}

function duplicateSpotMessage(status: string) {
  if (status === "pending") return "That place is already waiting for review.";
  if (status === "rejected") return "That place has already been submitted.";
  return "That place is already on the map.";
}

async function submitter() {
  const { userId } = await auth();
  if (!userId) return null;
  const user = await currentUser();
  const label =
    user?.username ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    "Angler";
  return { userId, label };
}

async function ensureCountryForSubmission(
  code: string,
  submittedBy: string,
  submittedByLabel: string,
) {
  const match = worldCountry(code);
  if (!match) return false;

  await withDb(async (db) => {
    const existing = await db
      .select({ code: fishingCountries.code })
      .from(fishingCountries)
      .where(eq(fishingCountries.code, match.code))
      .limit(1);
    if (existing.length > 0) return;
    await db.insert(fishingCountries).values({
      code: match.code,
      name: match.name,
      iso3: match.iso3,
      description: `A map of fishing places in ${match.name}.`,
      searchPlaceholder: "Search by name",
      sortOrder: 100,
      source: "submitted",
      status: "pending",
      submittedBy,
      submittedByLabel,
    });
  });
  return true;
}

export async function submitFishingSpot(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (honeypotFilled(formData)) {
    return { ok: true, nonce: Date.now() };
  }

  const country = normalizeCountryCode(String(formData.get("country") ?? ""));
  const match = worldCountry(country);
  if (!match) {
    return { ok: false, error: "Choose a country from the list." };
  }

  try {
    const kinds = await listCountryKinds(match.code);
    const submission = readSpotSubmission(
      match.code,
      formData,
      kinds.map((kind) => kind.kind),
    );
    if ("error" in submission) return { ok: false, error: submission.error };

    if (!clerkConfigured()) {
      return { ok: false, error: "Sign in is not connected yet." };
    }
    const owner = await submitter();
    if (!owner) {
      return { ok: false, error: "Sign in to submit a place to fish." };
    }

    const known = await ensureCountryForSubmission(match.code, owner.userId, owner.label);
    if (!known) {
      return { ok: false, error: "Choose a country from the list." };
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recent = await withDb(async (db) => {
      const rows = await db
        .select({ count: sql<number>`count(*)` })
        .from(fishingSpots)
        .where(
          and(
            eq(fishingSpots.submittedBy, owner.userId),
            eq(fishingSpots.source, "submitted"),
            gte(fishingSpots.createdAt, since),
          ),
        );
      return Number(rows[0]?.count ?? 0);
    });
    if (recent >= SPOT_SUBMIT_DAILY_LIMIT) {
      return { ok: false, error: "You have submitted enough places for today. Try again tomorrow." };
    }

    const duplicate = await withDb(async (db) => {
      const rows = await db
        .select({ status: fishingSpots.status })
        .from(fishingSpots)
        .where(
          and(
            eq(fishingSpots.country, match.code),
            sql`lower(${fishingSpots.name}) = ${submission.name.toLowerCase()}`,
          ),
        )
        .limit(1);
      return rows[0] ?? null;
    });
    if (duplicate) {
      return { ok: false, error: duplicateSpotMessage(duplicate.status) };
    }

    const id = await nextSpotId(match.code, submission.name);
    await withDb(async (db) => {
      const orderRows = await db
        .select({ sortOrder: sql<number>`coalesce(max(${fishingSpots.sortOrder}), -1)` })
        .from(fishingSpots)
        .where(eq(fishingSpots.country, match.code));
      const sortOrder = Number(orderRows[0]?.sortOrder ?? -1) + 1;
      await db.insert(fishingSpots).values({
        country: match.code,
        id,
        name: submission.name,
        latitude: submission.latitude,
        longitude: submission.longitude,
        kind: submission.kind,
        note: submission.note,
        websiteUrl: submission.websiteUrl,
        sortOrder,
        source: "submitted",
        status: "pending",
        submittedBy: owner.userId,
        submittedByLabel: owner.label,
      });
    });

    return { ok: true, nonce: Date.now() };
  } catch (error) {
    unstable_rethrow(error);
    await reportError(error);
    return { ok: false, error: "The place could not be saved." };
  }
}
