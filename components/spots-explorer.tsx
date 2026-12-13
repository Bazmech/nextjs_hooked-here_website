"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { safeWebsiteUrl, websiteHost } from "@/lib/format";
import type { FishingSpot } from "@/lib/fishing-spots";

const SpotsMap = dynamic(() => import("@/components/spots-map"), {
  ssr: false,
  loading: () => <div className="map-canvas">Opening the map…</div>,
});

export function SpotsExplorer({ spots }: { spots: readonly FishingSpot[] }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const ordered = useMemo(
    () =>
      [...spots].sort((a, b) => a.name.localeCompare(b.name, "en-GB", { sensitivity: "base" })),
    [spots],
  );
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? ordered.filter((spot) => spot.name.toLowerCase().includes(needle))
    : ordered;
  const selected = visible.find((spot) => spot.id === selectedId) ?? null;
  const website = safeWebsiteUrl(selected?.websiteUrl ?? null);
  const host = website ? websiteHost(website) : null;

  function selectSpot(id: string) {
    setSelectedId(id);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`spot-${id}`)?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "nearest",
    });
  }

  return (
    <div className="spots-layout">
      <section className="spots-panel" aria-label="Spot list">
        <div className="spots-panel-head">
          <label className="field">
            <span>Search by name</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Sunrise lakes, Barston…"
              autoComplete="off"
            />
          </label>
          <p className="spots-count" aria-live="polite">
            {needle
              ? `${visible.length} of ${ordered.length}`
              : `${ordered.length} on the map`}
          </p>
        </div>
        {selected ? (
          <div className="spots-detail">
            <h2>{selected.name}</h2>
            {selected.kind === "reservoir" ? <span className="badge">Reservoir</span> : null}
            {selected.note ? <p>{selected.note}</p> : null}
            {website && host ? (
              <p>
                <a
                  className="place-link"
                  href={website}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${host} (opens in a new tab)`}
                >
                  {host}
                </a>
              </p>
            ) : null}
            <button
              type="button"
              className="btn btn-quiet btn-small"
              onClick={() => setSelectedId(null)}
            >
              Show the whole map
            </button>
          </div>
        ) : null}
        {visible.length === 0 ? (
          <p className="spots-empty">No spots match that name.</p>
        ) : (
          <ul className="spots-scroll">
            {visible.map((spot) => {
              const isSelected = spot.id === selected?.id;
              return (
                <li key={spot.id} id={`spot-${spot.id}`}>
                  <button
                    type="button"
                    className={isSelected ? "spot-row is-selected" : "spot-row"}
                    aria-pressed={isSelected}
                    onClick={() => selectSpot(spot.id)}
                  >
                    <span>{spot.name}</span>
                    {spot.kind === "reservoir" ? <span className="badge">Reservoir</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <div className="spots-map" role="region" aria-label="Map of fishing spots">
        <SpotsMap spots={visible} selectedId={selected?.id ?? null} onSelect={selectSpot} />
      </div>
    </div>
  );
}
