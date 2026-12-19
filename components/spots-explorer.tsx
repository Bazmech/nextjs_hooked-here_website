"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { safeWebsiteUrl, websiteHost } from "@/lib/format";

export type SpotListItem = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  kind: string;
  note: string | null;
  websiteUrl: string | null;
  href?: string | null;
};

const SpotsMap = dynamic(() => import("@/components/spots-map"), {
  ssr: false,
  loading: () => <div className="map-canvas">Opening the map…</div>,
});

function defaultKindLabel(kind: string) {
  if (kind === "reservoir") return "Reservoir";
  if (kind === "fishery") return null;
  if (kind === "public") return "Public";
  if (kind === "private") return "Private";
  if (kind === "federal") return "Federal";
  if (kind === "trout-park") return "Trout park";
  if (kind === "night") return "Night";
  return kind;
}

export function SpotsExplorer({
  spots,
  kindLabels,
  searchPlaceholder = "Sunrise lakes, Barston…",
  mapLabel = "Map of fishing spots",
}: {
  spots: readonly SpotListItem[];
  kindLabels?: Readonly<Record<string, string>>;
  searchPlaceholder?: string;
  mapLabel?: string;
}) {
  const [query, setQuery] = useState("");
  const [kindFilter, setKindFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const ordered = useMemo(
    () =>
      [...spots].sort((a, b) => a.name.localeCompare(b.name, "en-GB", { sensitivity: "base" })),
    [spots],
  );

  const kinds = useMemo(() => {
    const values = Array.from(new Set(ordered.map((spot) => spot.kind))).sort((a, b) =>
      a.localeCompare(b),
    );
    return values;
  }, [ordered]);

  const showKindFilter = kinds.length > 1;

  const needle = query.trim().toLowerCase();
  const visible = ordered.filter((spot) => {
    if (kindFilter !== "all" && spot.kind !== kindFilter) return false;
    if (!needle) return true;
    return spot.name.toLowerCase().includes(needle);
  });

  const selected = visible.find((spot) => spot.id === selectedId) ?? null;
  const website = safeWebsiteUrl(selected?.websiteUrl ?? null);
  const host = website ? websiteHost(website) : null;

  function labelFor(kind: string) {
    return kindLabels?.[kind] ?? defaultKindLabel(kind);
  }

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
              placeholder={searchPlaceholder}
              autoComplete="off"
            />
          </label>
          {showKindFilter ? (
            <label className="field">
              <span>Pin type</span>
              <select value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}>
                <option value="all">All</option>
                {kinds.map((kind) => (
                  <option key={kind} value={kind}>
                    {labelFor(kind) ?? kind}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <p className="spots-count" aria-live="polite">
            {needle || kindFilter !== "all"
              ? `${visible.length} of ${ordered.length}`
              : `${ordered.length} on the map`}
          </p>
        </div>
        {selected ? (
          <div className="spots-detail">
            <h2>{selected.name}</h2>
            {labelFor(selected.kind) ? (
              <span className={`badge badge-${selected.kind}`}>{labelFor(selected.kind)}</span>
            ) : null}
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
            {selected.href ? (
              <p>
                <Link className="place-link" href={selected.href}>
                  Open the waters
                </Link>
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
              const label = labelFor(spot.kind);
              return (
                <li key={spot.id} id={`spot-${spot.id}`}>
                  <button
                    type="button"
                    className={isSelected ? "spot-row is-selected" : "spot-row"}
                    aria-pressed={isSelected}
                    onClick={() => selectSpot(spot.id)}
                  >
                    <span>{spot.name}</span>
                    {label ? <span className={`badge badge-${spot.kind}`}>{label}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <div className="spots-map" role="region" aria-label={mapLabel}>
        <SpotsMap spots={visible} selectedId={selected?.id ?? null} onSelect={selectSpot} />
      </div>
    </div>
  );
}
