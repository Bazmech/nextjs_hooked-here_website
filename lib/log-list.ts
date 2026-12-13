import { getTableName, sql, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { catches, catchLogs } from "@/db/schema";

function quoted(column: PgColumn): SQL {
  return sql.raw(`"${getTableName(column.table)}"."${column.name}"`);
}

// Drizzle renders a column as "id". Inside these subqueries PostgreSQL binds
// that name to catches.id, so the cover and the counts would always be empty.
// Every column is qualified so the outer log id stays catch_logs.id.
// The cover is the photograph chosen as the log image, when that row still
// belongs to this log. Otherwise it is the first photograph, in the same
// order as listCatches.
export function logListStats(branchKey: string) {
  const logId = quoted(catchLogs.id);
  const catchId = quoted(catches.id);
  const catchLogId = quoted(catches.logId);
  const branch = quoted(catches.branchKey);
  const createdAt = quoted(catches.createdAt);
  const latitude = quoted(catches.latitude);
  const longitude = quoted(catches.longitude);
  const coverCatchId = quoted(catchLogs.coverCatchId);
  const fromCatches = sql.raw(`"${getTableName(catches)}"`);

  return {
    catchCount: sql<number>`(select count(*)::int from ${fromCatches} where ${catchLogId} = ${logId} and ${branch} = ${branchKey})`,
    pinnedCount: sql<number>`(select count(*)::int from ${fromCatches} where ${catchLogId} = ${logId} and ${branch} = ${branchKey} and ${latitude} is not null and ${longitude} is not null)`,
    coverId: sql<string | null>`(select coalesce((select ${catchId} from ${fromCatches} where ${catchId} = ${coverCatchId} and ${catchLogId} = ${logId} and ${branch} = ${branchKey}), (select ${catchId} from ${fromCatches} where ${catchLogId} = ${logId} and ${branch} = ${branchKey} order by ${createdAt} asc, ${catchId} asc limit 1)))`,
  };
}
