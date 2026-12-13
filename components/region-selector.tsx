import Link from "next/link";
import { cacheLife } from "next/cache";
import { countLabel } from "@/lib/format";
import { fishingRegions } from "@/lib/fishing-regions";
import { fishingSpotCounts } from "@/lib/fishing-spots";

const regionCounts = {
  UK: fishingSpotCounts(),
} as const;

export async function RegionSelector() {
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
                <span className="kicker">{region.code}</span>
                <strong>{region.name}</strong>
                <span>
                  {countLabel(counts.fisheries, "fishery", "fisheries")} and{" "}
                  {countLabel(counts.reservoirs, "reservoir")}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function RegionSelectorFallback() {
  return (
    <div className="section-head">
      <div>
        <p className="kicker">Maps</p>
        <h1>Fishing spots</h1>
      </div>
    </div>
  );
}
