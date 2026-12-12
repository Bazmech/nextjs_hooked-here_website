import { auth } from "@clerk/nextjs/server";
import {
  buildLogExport,
  exportFilename,
  logExportToCsv,
  logExportToJson,
  parseExportFormat,
} from "@/lib/export";
import { clerkConfigured } from "@/lib/clerk-config";
import { databaseConfigured } from "@/lib/db";
import { isUuid } from "@/lib/ids";
import { getLog, listCatches } from "@/lib/queries";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!isUuid(id) || !databaseConfigured() || !clerkConfigured()) {
    return new Response(null, { status: 404 });
  }

  let userId: string | null = null;
  try {
    userId = (await auth()).userId;
  } catch {
    return new Response(null, { status: 404 });
  }
  if (!userId) return new Response(null, { status: 404 });

  const log = await getLog(id);
  if (!log || log.ownerId !== userId) return new Response(null, { status: 404 });

  const photographs = await listCatches(log.id);
  const format = parseExportFormat(new URL(request.url).searchParams.get("format"));
  const payload = buildLogExport(log, photographs);
  const body = format === "csv" ? logExportToCsv(payload) : logExportToJson(payload);
  const filename = exportFilename(log.name, format);

  return new Response(body, {
    headers: {
      "Content-Type":
        format === "csv" ? "text/csv; charset=utf-8" : "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
