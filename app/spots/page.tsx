import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { RegionMap } from "@/components/region-map";
import { countLabel } from "@/lib/format";
import { fishingRegions } from "@/lib/fishing-regions";
import { fishingSpotCounts } from "@/lib/fishing-spots";

export const metadata: Metadata = {
  title: "Fishing spots",
  description: "Choose a region to open its map of fisheries and reservoirs.",
};

const regionCounts = {
  UK: fishingSpotCounts(),
} as const;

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
        {fishingRegions.map((region) => {
          const counts = regionCounts[region.code];
          return (
            <li key={region.code}>
              <Link className="region-card" href={region.href}>
                <RegionMap code={region.code} />
                <span className="region-card-copy">
                  <span className="kicker">{region.code}</span>
                  <strong>{region.name}</strong>
                  <span>
                    {countLabel(counts.fisheries, "fishery", "fisheries")} and{" "}
                    {countLabel(counts.reservoirs, "reservoir")}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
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
