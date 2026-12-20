import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CatchExplorer } from "@/components/catch-explorer";
import { LoadingBank } from "@/components/loading-bank";
import { LogPlace } from "@/components/log-place";
import { databaseConfigured } from "@/lib/db";
import { countLabel, formatDate, logDescription } from "@/lib/format";
import { getLogByShareToken, listCatches } from "@/lib/queries";
import { isShareToken } from "@/lib/share";
import type { CatchView } from "@/lib/types";

type Params = { params: Promise<{ token: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { token } = await params;
  if (!isShareToken(token)) {
    return { title: "Page not found", robots: { index: false, follow: false } };
  }
  if (!databaseConfigured()) {
    return { title: "Shared log", robots: { index: false, follow: false } };
  }
  const log = await getLogByShareToken(token);
  if (!log) return { title: "Page not found", robots: { index: false, follow: false } };
  const photos = await listCatches(log.id);
  const cover = photos[0];
  return {
    title: log.name,
    description: logDescription(log.name, log.placeName, "A shared catch log on Hooked Here."),
    robots: { index: false, follow: false },
    openGraph: cover
      ? { images: [`/media/${cover.id}?t=${encodeURIComponent(token)}`] }
      : undefined,
  };
}

async function SharedLog({ params }: Params) {
  const { token } = await params;
  if (!isShareToken(token)) notFound();
  if (!databaseConfigured()) {
    return (
      <section className="notice">
        <h2>The ledger is not connected</h2>
        <p>This environment does not have a Neon database URL yet.</p>
      </section>
    );
  }
  const log = await getLogByShareToken(token);
  if (!log) notFound();
  const photos = await listCatches(log.id);
  const catches: CatchView[] = photos.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    latitude: row.latitude,
    longitude: row.longitude,
    imageUrl: `/media/${row.id}?t=${encodeURIComponent(token)}`,
    capturedAt: row.capturedAt ? row.capturedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <>
      <div className="section-head log-head">
        <div>
          <p className="kicker">{log.visibility === "private" ? "Private link" : "Shared log"}</p>
          <h1>{log.name}</h1>
          <LogPlace placeName={log.placeName} websiteUrl={log.websiteUrl} />
          <p className="muted">
            {countLabel(photos.length, "photograph")} · Updated {formatDate(log.updatedAt)}
          </p>
        </div>
      </div>
      <section className="notice">
        <p>
          {log.visibility === "private"
            ? "This log is private. Anyone with this address can view it."
            : "This log is also listed on the public catch log."}
        </p>
      </section>
      {catches.length === 0 ? (
        <section className="notice">
          <h2>No photographs yet</h2>
          <p>The log is open, and it is still empty.</p>
        </section>
      ) : (
        <CatchExplorer catches={catches} />
      )}
    </>
  );
}

export default function SharePage({ params }: Params) {
  return (
    <div className="page">
      <Suspense fallback={<LoadingBank label="Opening the shared log…" />}>
        <SharedLog params={params} />
      </Suspense>
    </div>
  );
}
