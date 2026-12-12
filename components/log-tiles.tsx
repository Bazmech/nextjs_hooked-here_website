import Image from "next/image";
import Link from "next/link";
import { countLabel, formatDate } from "@/lib/format";
import type { LogCard } from "@/lib/types";

export function LogTiles({
  logs,
  hrefFor,
  showOwner = false,
  showVisibility = false,
}: {
  logs: LogCard[];
  hrefFor: (id: string) => string;
  showOwner?: boolean;
  showVisibility?: boolean;
}) {
  return (
    <ul className="tile-grid">
      {logs.map((log) => (
        <li key={log.id}>
          <Link className="log-tile" href={hrefFor(log.id)}>
            <span className="photo-frame">
              {log.coverId ? (
                <Image
                  src={`/media/${log.coverId}`}
                  alt=""
                  fill
                  unoptimized
                  sizes="(min-width: 860px) 250px, 50vw"
                />
              ) : (
                <span className="tile-empty">No photo</span>
              )}
              {showVisibility ? (
                <span
                  className={
                    log.visibility === "public" ? "badge tile-badge" : "badge badge-private tile-badge"
                  }
                >
                  {log.visibility}
                </span>
              ) : null}
            </span>
            <span className="copy">
              <h2>{log.name}</h2>
              <span className="ledger-meta">
                {showOwner && log.ownerLabel ? `${log.ownerLabel} · ` : ""}
                {log.placeName ? `${log.placeName} · ` : ""}
                {countLabel(log.catchCount, "photograph")} · {countLabel(log.pinnedCount, "pin")} ·{" "}
                {formatDate(log.updatedAt)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
