import Image from "next/image";
import Link from "next/link";
import { countLabel, formatDate } from "@/lib/format";
import type { LogCard } from "@/lib/types";

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M4 16.5V20h3.5L19.2 8.3a1.8 1.8 0 0 0 0-2.5l-.9-.9a1.8 1.8 0 0 0-2.5 0L4 16.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M13.2 6.1 17.9 10.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LogTiles({
  logs,
  hrefFor,
  editHrefFor,
  showOwner = false,
  showVisibility = false,
}: {
  logs: LogCard[];
  hrefFor: (id: string) => string;
  editHrefFor?: (id: string) => string;
  showOwner?: boolean;
  showVisibility?: boolean;
}) {
  return (
    <ul className="tile-grid">
      {logs.map((log) => (
        <li key={log.id} className={editHrefFor ? "tile-item" : undefined}>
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
          {editHrefFor ? (
            <Link className="tile-edit" href={editHrefFor(log.id)} aria-label={`Edit ${log.name}`}>
              <EditIcon />
            </Link>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
