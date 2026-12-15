"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { safeWebsiteUrl, websiteHost } from "@/lib/format";
import { waterKindLabel, type ClubWater, type WaterKind } from "@/lib/club-waters";

const WatersMap = dynamic(() => import("@/components/waters-map"), {
  ssr: false,
  loading: () => <div className="map-canvas">Opening the map…</div>,
});

export function WatersExplorer({ waters }: { waters: readonly ClubWater[] }) {
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const ordered = useMemo(
    () => [...waters].sort((a, b) => a.name.localeCompare(b.name, "en-GB", { sensitivity: "base" })),
    [waters],
  );

  const needle = query.trim().toLowerCase();
  const visible = ordered.filter((water) => {
    if (kindFilter !== "all" && water.kind !== kindFilter) return false;
    if (!needle) return true;
    return `${water.name} ${water.watercourse} ${water.access} ${water.note}`.toLowerCase().includes(needle);
  });

  const selected = visible.find((water) => water.id === selectedId) ?? null;
  const website = safeWebsiteUrl(selected?.sourceUrl ?? null);
  const host = website ? websiteHost(website) : null;

  function selectWater(id: string) {
    setSelectedId(id);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`water-${id}`)?.scrollIntoView({
      behavior: reduce ? "auto" : "smooth",
      block: "nearest",
    });
  }

  return (
    <div className="spots-layout">
      <section className="spots-panel" aria-label="Waters">
        <div className="spots-panel-head">
          <label className="field">
            <span>Search</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Wharfe, Kippax, canal…"
              autoComplete="off"
            />
          </label>
          <label className="field">
            <span>Water</span>
            <select value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}>
              <option value="all">All</option>
              <option value="lake">Lakes</option>
              <option value="river">River stretches</option>
              <option value="canal">Canal stretches</option>
            </select>
          </label>
          <ul className="water-legend">
            <li>
              <i className="spot-pin is-lake" /> Lakes
            </li>
            <li>
              <i className="spot-pin is-river" /> River stretches
            </li>
            <li>
              <i className="spot-pin is-canal" /> Canal stretches
            </li>
          </ul>
          <p className="spots-count" aria-live="polite">
            {needle || kindFilter !== "all"
              ? `${visible.length} of ${ordered.length}`
              : `${ordered.length} on the map`}
          </p>
        </div>
        {selected ? (
          <WaterDetail water={selected} host={host} website={website} onClear={() => setSelectedId(null)} />
        ) : null}
        {visible.length === 0 ? (
          <p className="spots-empty">No waters match that search.</p>
        ) : (
          <ul className="spots-scroll">
            {visible.map((water) => {
              const isSelected = water.id === selected?.id;
              return (
                <li key={water.id} id={`water-${water.id}`}>
                  <button
                    type="button"
                    className={isSelected ? "spot-row is-selected" : "spot-row"}
                    aria-pressed={isSelected}
                    onClick={() => selectWater(water.id)}
                  >
                    <span>{water.name}</span>
                    <span className={`badge badge-${water.closed ? "closed" : water.kind}`}>
                      {water.closed ? "Closed" : waterKindLabel(water.kind)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <div className="spots-map" role="region" aria-label="Map of club waters">
        <WatersMap waters={visible} selectedId={selected?.id ?? null} onSelect={selectWater} />
      </div>
    </div>
  );
}

function WaterDetail({
  water,
  host,
  website,
  onClear,
}: {
  water: ClubWater;
  host: string | null;
  website: string | null;
  onClear: () => void;
}) {
  return (
    <div className="spots-detail">
      <h2>{water.name}</h2>
      <span className={`badge badge-${water.kind}`}>{waterKindLabel(water.kind as WaterKind)}</span>
      {water.closed ? <span className="badge badge-closed">Closed</span> : null}
      <p>{water.watercourse}</p>
      <p>{water.access}</p>
      <p>{water.note}</p>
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
      <button type="button" className="btn btn-quiet btn-small" onClick={onClear}>
        Show the whole map
      </button>
    </div>
  );
}
