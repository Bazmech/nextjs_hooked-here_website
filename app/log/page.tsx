import type { Metadata } from "next";
import Link from "next/link";
import { LogTiles } from "@/components/log-tiles";
import { requireOwner } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { listOwnerLogs } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Your logs",
  robots: { index: false, follow: false },
};

export default async function YourLogsPage() {
  const owner = await requireOwner();
  if (!databaseConfigured()) {
    return (
      <div className="page">
        <section className="notice">
          <h1>Your logs</h1>
          <p>This environment does not have a Neon database URL yet.</p>
        </section>
      </div>
    );
  }
  const logs = await listOwnerLogs(owner.userId);

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <p className="kicker">Your bank</p>
          <h1>Your logs</h1>
        </div>
        <Link className="btn btn-brass" href="/log/new">
          New log
        </Link>
      </div>
      {logs.length === 0 ? (
        <section className="notice">
          <h2>Nothing on the bank yet</h2>
          <p>Open a log, then add the photographs from the session.</p>
        </section>
      ) : (
        <LogTiles
          logs={logs}
          hrefFor={(id) => `/log/${id}`}
          editHrefFor={(id) => `/log/${id}/edit`}
          showVisibility
        />
      )}
    </div>
  );
}
