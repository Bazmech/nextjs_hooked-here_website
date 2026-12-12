import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatchExplorer } from "@/components/catch-explorer";
import { LogPlace } from "@/components/log-place";
import { requireOwner } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { countLabel, formatDate } from "@/lib/format";
import { isUuid } from "@/lib/ids";
import { getLog, listCatches } from "@/lib/queries";
import type { CatchView } from "@/lib/types";

type Params = { params: Promise<{ id: string }> };

function viewsFor(rows: Awaited<ReturnType<typeof listCatches>>): CatchView[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    latitude: row.latitude,
    longitude: row.longitude,
    imageUrl: `/media/${row.id}`,
    capturedAt: row.capturedAt ? row.capturedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  }));
}

export const metadata: Metadata = {
  title: "Log",
  robots: { index: false, follow: false },
};

export default async function ViewLogPage({ params }: Params) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const owner = await requireOwner();
  if (!databaseConfigured()) {
    return (
      <div className="page">
        <section className="notice">
          <h1>Log</h1>
          <p>This environment does not have a Neon database URL yet.</p>
        </section>
      </div>
    );
  }
  const log = await getLog(id);
  if (!log || log.ownerId !== owner.userId) notFound();
  const photos = await listCatches(log.id);

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <p className="kicker">
            <Link href="/log">Your logs</Link>
          </p>
          <h1>{log.name}</h1>
          <LogPlace placeName={log.placeName} websiteUrl={log.websiteUrl} />
          <p className="muted">
            {log.visibility === "public" ? "Public" : "Private"} · {countLabel(photos.length, "photograph")} ·
            Updated {formatDate(log.updatedAt)}
          </p>
        </div>
        <Link className="btn btn-quiet btn-small" href={`/log/${log.id}/edit`}>
          Edit
        </Link>
      </div>
      {photos.length === 0 ? (
        <section className="notice">
          <h2>No photographs yet</h2>
          <p>This log is open, and it is still empty.</p>
        </section>
      ) : (
        <CatchExplorer catches={viewsFor(photos)} />
      )}
    </div>
  );
}
