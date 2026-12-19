import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { Suspense } from "react";
import { RegionMap } from "@/components/region-map";
import { SpotsGlobePanel } from "@/components/spots-globe-panel";
import { SpotSubmitPanel } from "@/components/spot-submit-panel";
import { countLabel } from "@/lib/format";
import { listFishingCountries } from "@/lib/fishing-country-queries";
import { listFishingSpots } from "@/lib/fishing-spot-queries";
import { fishingSpotCounts } from "@/lib/fishing-spots";
import { FISHING_SPOTS_TAG } from "@/lib/fishing-spots-cache";
import { fishingSpotFrCounts, type FranceFishingSpot } from "@/lib/fishing-spots-fr";
import { databaseConfigured } from "@/lib/db";

export const metadata: Metadata = {
  title: "Fishing spots",
  description: "Choose a region to open its map of fishing places.",
};

function regionSummary(code: string, spots: Awaited<ReturnType<typeof listFishingSpots>>) {
  if (code === "UK") {
    const counts = fishingSpotCounts(
      spots.map((spot) => ({
        ...spot,
        kind: spot.kind === "reservoir" ? "reservoir" : "fishery",
      })),
    );
    return `${countLabel(counts.fisheries, "fishery", "fisheries")} and ${countLabel(counts.reservoirs, "reservoir")}`;
  }
  if (code === "FR") {
    const counts = fishingSpotFrCounts(spots as FranceFishingSpot[]);
    return `${countLabel(counts.total, "place")} · private, public, federal, trout, night`;
  }
  return countLabel(spots.length, "place");
}

async function CachedRegions() {
  "use cache";
  cacheLife("max");
  cacheTag(FISHING_SPOTS_TAG);

  if (!databaseConfigured()) {
    return (
      <section className="notice">
        <h2>The fishing spots are not connected</h2>
        <p>This environment does not have a Neon database URL yet.</p>
      </section>
    );
  }

  const countries = await listFishingCountries();
  const featured = countries.filter((country) => country.code === "UK" || country.code === "FR");
  const spotsByCountry = await Promise.all(
    featured.map(async (country) => ({
      country,
      spots: await listFishingSpots(country.code),
    })),
  );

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
        {spotsByCountry.map(({ country, spots }) => (
          <li key={country.code}>
            <Link className="region-card" href={country.href}>
              <RegionMap code={country.code} />
              <span className="region-card-copy">
                <span className="kicker">{country.code}</span>
                <strong>{country.name}</strong>
                <span>{regionSummary(country.code, spots)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="spots-globe-block">
        <div className="section-head">
          <div>
            <p className="kicker">World</p>
            <h2>Countries with fishing spots</h2>
          </div>
        </div>
        <SpotsGlobePanel
          countries={countries.map((country) => ({
            iso3: country.iso3,
            name: country.name,
            href: country.href,
          }))}
        />
      </section>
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

function SpotSubmitFallback() {
  return (
    <section className="panel spot-submit" aria-busy="true">
      <h2>Submit a place to fish</h2>
    </section>
  );
}

export default function FishingSpotsPage() {
  return (
    <div className="page">
      <Suspense fallback={<RegionsFallback />}>
        <CachedRegions />
      </Suspense>
      <Suspense fallback={<SpotSubmitFallback />}>
        <SpotSubmitPanel signInPath="/spots" />
      </Suspense>
    </div>
  );
}
