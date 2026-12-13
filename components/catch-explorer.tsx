"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useMemo, useState } from "react";
import type { CatchView } from "@/lib/types";
import { formatDateTime } from "@/lib/format";

const SwimMap = dynamic(() => import("@/components/swim-map"), {
  ssr: false,
  loading: () => <div className="map-canvas">Opening the map…</div>,
});

export function CatchExplorer({ catches }: { catches: CatchView[] }) {
  const pinned = useMemo(
    () =>
      catches.flatMap((item) =>
        item.latitude != null && item.longitude != null
          ? [{ id: item.id, latitude: item.latitude, longitude: item.longitude, title: item.title }]
          : [],
      ),
    [catches],
  );
  const [selectedId, setSelectedId] = useState<string | null>(pinned[0]?.id ?? null);

  function selectFromMap(id: string) {
    setSelectedId(id);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`catch-${id}`)?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "nearest",
    });
  }

  return (
    <div className="stack">
      {pinned.length > 0 ? (
        <div className="map-frame">
          <SwimMap
            mode="show"
            points={pinned}
            selectedId={selectedId}
            onSelect={selectFromMap}
          />
        </div>
      ) : (
        <p className="muted">None of these photographs have a map pin.</p>
      )}
      <div className="photo-grid">
        {catches.map((item) => {
          const title = item.title?.trim() || "";
          return (
            <article
              key={item.id}
              id={`catch-${item.id}`}
              className={item.id === selectedId ? "photo-card is-active" : "photo-card"}
            >
              <button
                type="button"
                className="photo-select"
                onClick={() => setSelectedId(item.id)}
              >
                <span className="photo-frame">
                  <Image
                    src={item.imageUrl}
                    alt={title || "Catch photograph"}
                    fill
                    unoptimized
                    sizes="(min-width: 860px) 250px, 50vw"
                  />
                </span>
              </button>
              <div className="copy">
                {title ? <h2 className="serif">{title}</h2> : null}
                {item.capturedAt ? (
                  <p className="muted">Taken {formatDateTime(item.capturedAt)}</p>
                ) : null}
                {item.description ? <p className="description">{item.description}</p> : null}
                {item.latitude != null && item.longitude != null ? (
                  <p className="muted">
                    {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}
                  </p>
                ) : (
                  <p className="muted">No pin</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
