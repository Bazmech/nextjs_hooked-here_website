import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { SpotsExplorer } from "@/components/spots-explorer";
import { countLabel } from "@/lib/format";
import {
  fishingSpotFrCounts,
  fishingSpotsFr,
  franceSpotKindLabel,
} from "@/lib/fishing-spots-fr";

export const metadata: Metadata = {
  title: "France",
  description:
    "A map of fishing places in France: public waters, private ticket lakes, federal carpodromes, trout parks, and night stretches.",
};

const kindLabels = {
  public: franceSpotKindLabel("public"),
  private: franceSpotKindLabel("private"),
  federal: franceSpotKindLabel("federal"),
  "trout-park": franceSpotKindLabel("trout-park"),
  night: franceSpotKindLabel("night"),
} as const;

async function CachedFrSpots() {
  "use cache";
  cacheLife("max");

  const counts = fishingSpotFrCounts();

  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">
            <Link href="/spots">Fishing spots</Link>
          </p>
          <h1>France</h1>
        </div>
        <p className="muted">
          {countLabel(counts.total, "place")}: {counts.private} private, {counts.public} public,{" "}
          {counts.federal} federal, {counts["trout-park"]} trout parks, {counts.night} night.
        </p>
      </div>
      <SpotsExplorer
        spots={fishingSpotsFr}
        kindLabels={kindLabels}
        searchPlaceholder="Lac du Der, Brillac…"
      />
    </>
  );
}

function FrSpotsFallback() {
  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">Fishing spots</p>
          <h1>France</h1>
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

export default function FrSpotsPage() {
  return (
    <div className="page">
      <Suspense fallback={<FrSpotsFallback />}>
        <CachedFrSpots />
      </Suspense>
    </div>
  );
}
