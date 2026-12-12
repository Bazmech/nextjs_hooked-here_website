import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatchExplorer } from "@/components/catch-explorer";
import { LoadingBank } from "@/components/loading-bank";
import { LogPlace } from "@/components/log-place";
import { auth } from "@clerk/nextjs/server";
import { clerkConfigured } from "@/lib/clerk-config";
import { databaseConfigured } from "@/lib/db";
import { countLabel, formatDate, logDescription } from "@/lib/format";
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

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  if (!isUuid(id)) return { title: "Page not found" };
  if (!databaseConfigured()) return { title: "Catch log" };
  const log = await getLog(id);
  if (!log || log.visibility !== "public") return { title: "Page not found" };
  const photos = await listCatches(id);
  return {
    title: log.name,
    description: logDescription(
      log.name,
      log.placeName,
      `${countLabel(photos.length, "photograph")} on Hooked Here.`,
    ),
    openGraph: photos[0] ? { images: [`/media/${photos[0].id}`] } : undefined,
  };
}

async function OwnerLink({ ownerId, logId }: { ownerId: string; logId: string }) {
  if (!clerkConfigured()) return null;
  let userId: string | null = null;
  try {
    ({ userId } = await auth());
  } catch {
    return null;
  }
  if (userId !== ownerId) return null;
  return (
    <Link className="btn btn-quiet btn-small" href={`/log/${logId}/edit`}>
      Edit this log
    </Link>
  );
}

async function PublicLog({ params }: Params) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  if (!databaseConfigured()) {
    return (
      <section className="notice">
        <h2>The ledger is not connected</h2>
        <p>This environment does not have a Neon database URL yet.</p>
      </section>
    );
  }
  const log = await getLog(id);
  if (!log || log.visibility !== "public") notFound();
  const photos = await listCatches(log.id);
  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">Public catch log</p>
          <h1>{log.name}</h1>
          <LogPlace placeName={log.placeName} websiteUrl={log.websiteUrl} />
          <p className="muted">
            {log.ownerLabel ? `${log.ownerLabel} · ` : ""}
            {countLabel(photos.length, "photograph")} · Updated {formatDate(log.updatedAt)}
          </p>
        </div>
        <Suspense fallback={null}>
          <OwnerLink ownerId={log.ownerId} logId={log.id} />
        </Suspense>
      </div>
      {photos.length === 0 ? (
        <section className="notice">
          <h2>No photographs yet</h2>
          <p>This log is public, and it is still empty.</p>
        </section>
      ) : (
        <CatchExplorer catches={viewsFor(photos)} />
      )}
    </>
  );
}

export default function PublicLogPage({ params }: Params) {
  return (
    <div className="page">
      <Suspense fallback={<LoadingBank />}>
        <PublicLog params={params} />
      </Suspense>
    </div>
  );
}
