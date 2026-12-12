import "server-only";

import { and, asc, desc, eq, sql } from "drizzle-orm";
import { catches, catchLogs } from "@/db/schema";
import { getBranchKey } from "@/lib/branch";
import { withDb } from "@/lib/db";
import type { LogCard } from "@/lib/types";

const PAGE_SIZE = 10;

function stats(branchKey: string) {
  return {
    catchCount: sql<number>`(select count(*)::int from catches where log_id = ${catchLogs.id} and branch_key = ${branchKey})`,
    pinnedCount: sql<number>`(select count(*)::int from catches where log_id = ${catchLogs.id} and branch_key = ${branchKey} and latitude is not null and longitude is not null)`,
    coverId: sql<string | null>`(select id from catches where log_id = ${catchLogs.id} and branch_key = ${branchKey} order by created_at asc limit 1)`,
  };
}

function toCard(row: {
  id: string;
  name: string;
  visibility: "private" | "public";
  ownerLabel: string | null;
  updatedAt: Date;
  catchCount: number;
  pinnedCount: number;
  coverId: string | null;
}): LogCard {
  return {
    id: row.id,
    name: row.name,
    visibility: row.visibility,
    ownerLabel: row.ownerLabel,
    updatedAt: row.updatedAt.toISOString(),
    catchCount: Number(row.catchCount ?? 0),
    pinnedCount: Number(row.pinnedCount ?? 0),
    coverId: row.coverId,
  };
}

export async function listPublicLogs(page: number) {
  const branchKey = getBranchKey();
  const requested = Math.min(Math.max(page, 1), 1000);
  return withDb(async (db) => {
    const where = and(eq(catchLogs.branchKey, branchKey), eq(catchLogs.visibility, "public"));
    const [countRow] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(catchLogs)
      .where(where);
    const total = Number(countRow?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const current = Math.min(requested, total === 0 ? 1 : totalPages);
    const rows = await db
      .select({
        id: catchLogs.id,
        name: catchLogs.name,
        visibility: catchLogs.visibility,
        ownerLabel: catchLogs.ownerLabel,
        updatedAt: catchLogs.updatedAt,
        ...stats(branchKey),
      })
      .from(catchLogs)
      .where(where)
      .orderBy(desc(catchLogs.updatedAt))
      .limit(PAGE_SIZE)
      .offset((current - 1) * PAGE_SIZE);

    return {
      page: current,
      total,
      totalPages,
      pageSize: PAGE_SIZE,
      logs: rows.map(toCard),
    };
  });
}

export async function listOwnerLogs(ownerId: string) {
  const branchKey = getBranchKey();
  return withDb(async (db) => {
    const rows = await db
      .select({
        id: catchLogs.id,
        name: catchLogs.name,
        visibility: catchLogs.visibility,
        ownerLabel: catchLogs.ownerLabel,
        updatedAt: catchLogs.updatedAt,
        ...stats(branchKey),
      })
      .from(catchLogs)
      .where(and(eq(catchLogs.branchKey, branchKey), eq(catchLogs.ownerId, ownerId)))
      .orderBy(desc(catchLogs.updatedAt));
    return rows.map(toCard);
  });
}

export async function getLog(id: string) {
  const branchKey = getBranchKey();
  return withDb(async (db) => {
    const [log] = await db
      .select()
      .from(catchLogs)
      .where(and(eq(catchLogs.id, id), eq(catchLogs.branchKey, branchKey)))
      .limit(1);
    return log ?? null;
  });
}

export async function getLogByShareToken(token: string) {
  const branchKey = getBranchKey();
  return withDb(async (db) => {
    const [log] = await db
      .select()
      .from(catchLogs)
      .where(and(eq(catchLogs.shareToken, token), eq(catchLogs.branchKey, branchKey)))
      .limit(1);
    return log ?? null;
  });
}

export async function listCatches(logId: string) {
  const branchKey = getBranchKey();
  return withDb(async (db) => {
    return db
      .select()
      .from(catches)
      .where(and(eq(catches.logId, logId), eq(catches.branchKey, branchKey)))
      .orderBy(asc(catches.createdAt));
  });
}

export async function getCatch(catchId: string) {
  const branchKey = getBranchKey();
  return withDb(async (db) => {
    const [row] = await db
      .select({
        catch: catches,
        log: catchLogs,
      })
      .from(catches)
      .innerJoin(catchLogs, eq(catches.logId, catchLogs.id))
      .where(
        and(
          eq(catches.id, catchId),
          eq(catches.branchKey, branchKey),
          eq(catchLogs.branchKey, branchKey),
        ),
      )
      .limit(1);
    return row ?? null;
  });
}

export async function listPublicSitemapLogs() {
  const branchKey = getBranchKey();
  return withDb(async (db) => {
    return db
      .select({
        id: catchLogs.id,
        updatedAt: catchLogs.updatedAt,
      })
      .from(catchLogs)
      .where(and(eq(catchLogs.branchKey, branchKey), eq(catchLogs.visibility, "public")))
      .orderBy(desc(catchLogs.updatedAt))
      .limit(200);
  });
}
