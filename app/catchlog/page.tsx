import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { Suspense } from "react";
import { LogTiles } from "@/components/log-tiles";
import { LoadingBank } from "@/components/loading-bank";
import { Pagination } from "@/components/pagination";
import { getBranchKey } from "@/lib/branch";
import { databaseConfigured } from "@/lib/db";
import { publicCatchLogTag } from "@/lib/public-catch-log";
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

  return (
    <CachedPublicLogs page={parsePage(params.page)} branchKey={getBranchKey()} />
  );
}

async function CachedPublicLogs({ page, branchKey }: { page: number; branchKey: string }) {
  "use cache: remote";
  cacheLife("max");
  cacheTag(publicCatchLogTag(branchKey));

  const result = await listPublicLogs(page, branchKey);
  return (
    <>
      {result.logs.length === 0 ? (
        <section className="notice">
          <h2>No public logs yet</h2>
          <p>When someone marks a log public, it will sit here with its photographs and pins.</p>
        </section>
      ) : (
        <LogTiles logs={result.logs} hrefFor={(id) => `/catchlog/${id}`} showOwner />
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
