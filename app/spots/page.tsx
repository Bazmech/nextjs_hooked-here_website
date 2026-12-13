import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { SpotsExplorer } from "@/components/spots-explorer";
import { countLabel } from "@/lib/format";
import { fishingSpots } from "@/lib/fishing-spots";

export const metadata: Metadata = {
  title: "Fishing spots",
  description:
    "A map of UK fisheries and reservoirs. Names, notes, and websites where they were written down.",
};

async function CachedFishingSpots() {
  "use cache";
  // The list is part of the site and rarely changes. max keeps it in the prerendered shell.
  cacheLife("max");

  const fisheries = fishingSpots.filter((spot) => spot.kind === "fishery").length;
  const reservoirs = fishingSpots.length - fisheries;

  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">UK</p>
          <h1>Fishing spots</h1>
        </div>
        <p className="muted">
          {countLabel(fisheries, "fishery", "fisheries")} and {countLabel(reservoirs, "reservoir")}.
        </p>
      </div>
      <SpotsExplorer spots={fishingSpots} />
    </>
  );
}

function FishingSpotsFallback() {
  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">UK</p>
          <h1>Fishing spots</h1>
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

export default function FishingSpotsPage() {
  return (
    <div className="page">
      <Suspense fallback={<FishingSpotsFallback />}>
        <CachedFishingSpots />
      </Suspense>
    </div>
  );
}
