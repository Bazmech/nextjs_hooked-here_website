import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireOwner } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { countLabel, formatDate } from "@/lib/format";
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
        <ul className="ledger">
          {logs.map((log) => (
            <li key={log.id}>
              <Link className="ledger-row" href={`/log/${log.id}`}>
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
                    {log.placeName ? `${log.placeName} · ` : ""}
                    {countLabel(log.catchCount, "photograph")} · {countLabel(log.pinnedCount, "pin")} ·{" "}
                    {formatDate(log.updatedAt)}
                  </span>
                </span>
                <span className={log.visibility === "public" ? "badge" : "badge badge-private"}>
                  {log.visibility}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
