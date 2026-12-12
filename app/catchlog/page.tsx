import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingBank } from "@/components/loading-bank";
import { Pagination } from "@/components/pagination";
import { databaseConfigured } from "@/lib/db";
import { countLabel, formatDate } from "@/lib/format";
import { listPublicLogs } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Catch log",
  description: "Public catch logs on Hooked Here. Photographs, notes, and the swims they came from.",
};

function parsePage(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number.parseInt(raw ?? "1", 10);
  if (!Number.isFinite(page) || page < 1) return 1;
  return Math.min(page, 1000);
}

async function CatchLogList({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (!databaseConfigured()) {
    return (
      <section className="notice">
        <h2>The ledger is not connected</h2>
        <p>This environment does not have a Neon database URL yet.</p>
      </section>
    );
  }

  const result = await listPublicLogs(parsePage(params.page));
  return (
    <>
      {result.logs.length === 0 ? (
        <section className="notice">
          <h2>No public logs yet</h2>
          <p>When someone marks a log public, it will sit here with its photographs and pins.</p>
        </section>
      ) : (
        <ul className="ledger">
          {result.logs.map((log) => (
            <li key={log.id}>
              <Link className="ledger-row" href={`/catchlog/${log.id}`}>
                {log.coverId ? (
                  <span className="thumb">
                    <Image src={`/media/${log.coverId}`} alt="" fill unoptimized sizes="112px" />
                  </span>
                ) : (
                  <span className="thumb-empty">No photo</span>
                )}
                <span>
                  <h2>{log.name}</h2>
                  <span className="ledger-meta">
                    {log.ownerLabel ? `${log.ownerLabel} · ` : ""}
                    {log.placeName ? `${log.placeName} · ` : ""}
                    {countLabel(log.catchCount, "photograph")} · {countLabel(log.pinnedCount, "pin")} ·{" "}
                    {formatDate(log.updatedAt)}
                  </span>
                </span>
                <span className="muted">Open</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={result.page} totalPages={result.totalPages} path="/catchlog" />
    </>
  );
}

export default function CatchLogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="page">
      <div className="section-head">
        <div>
          <p className="kicker">Public</p>
          <h1>Catch log</h1>
        </div>
        <p className="muted">Logs their owners have chosen to leave on the bank.</p>
      </div>
      <Suspense fallback={<LoadingBank label="Fetching the ledger…" />}>
        <CatchLogList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
