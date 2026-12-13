import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { RegionOverlay } from "@/components/region-overlay";
import { SpotsExplorer } from "@/components/spots-explorer";
import { countLabel } from "@/lib/format";
import { fishingSpotCounts, fishingSpots } from "@/lib/fishing-spots";

export const metadata: Metadata = {
  title: "United Kingdom",
  description:
    "A map of fisheries and reservoirs in the United Kingdom. Names, notes, and websites where they were written down.",
};

async function CachedUkSpots() {
  "use cache";
  // The list is part of the site and rarely changes. max keeps it in the prerendered shell.
  cacheLife("max");

  const { fisheries, reservoirs } = fishingSpotCounts();

  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">
            <Link href="/spots">Fishing spots</Link>
          </p>
          <h1 id="region-sheet-title">United Kingdom</h1>
        </div>
        <div className="region-sheet-actions">
          <p className="muted">
            {countLabel(fisheries, "fishery", "fisheries")} and {countLabel(reservoirs, "reservoir")}.
          </p>
          <Link className="btn btn-quiet btn-small" href="/spots">
            Close
          </Link>
        </div>
      </div>
      <SpotsExplorer spots={fishingSpots} />
    </>
  );
}

function UkSpotsFallback() {
  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">Fishing spots</p>
          <h1 id="region-sheet-title">United Kingdom</h1>
        </div>
      </div>
      <div className="spots-layout" aria-busy="true">
        <div className="spots-panel" />
        <div className="spots-map">
          <div className="map-canvas">Opening the map…</div>
        </div>
      </div>
    </>
  );
}

export default function UkSpotsPage() {
  return (
    <RegionOverlay>
      <Suspense fallback={<UkSpotsFallback />}>
        <CachedUkSpots />
      </Suspense>
    </RegionOverlay>
  );
}
