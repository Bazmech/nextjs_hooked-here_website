import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { RegionMap } from "@/components/region-map";
import { countLabel } from "@/lib/format";
import { fishingRegions } from "@/lib/fishing-regions";
import { fishingSpotCounts } from "@/lib/fishing-spots";
import { fishingSpotFrCounts } from "@/lib/fishing-spots-fr";

export const metadata: Metadata = {
  title: "Fishing spots",
  description: "Choose a region to open its map of fishing places.",
};

function regionSummary(code: (typeof fishingRegions)[number]["code"]) {
  if (code === "UK") {
    const counts = fishingSpotCounts();
    return `${countLabel(counts.fisheries, "fishery", "fisheries")} and ${countLabel(counts.reservoirs, "reservoir")}`;
  }
  const counts = fishingSpotFrCounts();
  return `${countLabel(counts.total, "place")} · private, public, federal, trout, night`;
}

async function CachedRegions() {
  "use cache";
  cacheLife("max");

  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">Maps</p>
          <h1>Fishing spots</h1>
        </div>
        <p className="lede">Choose a region to open its map.</p>
      </div>
      <ul className="region-grid">
        {fishingRegions.map((region) => (
          <li key={region.code}>
            <Link className="region-card" href={region.href}>
              <RegionMap code={region.code} />
              <span className="region-card-copy">
                <span className="kicker">{region.code}</span>
                <strong>{region.name}</strong>
                <span>{regionSummary(region.code)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function RegionsFallback() {
  return (
    <div className="section-head">
      <div>
        <p className="kicker">Maps</p>
        <h1>Fishing spots</h1>
      </div>
    </div>
  );
}

export default function FishingSpotsPage() {
  return (
    <div className="page">
      <Suspense fallback={<RegionsFallback />}>
        <CachedRegions />
      </Suspense>
    </div>
  );
}
