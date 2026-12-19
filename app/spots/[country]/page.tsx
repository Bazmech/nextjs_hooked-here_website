import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SpotsExplorer } from "@/components/spots-explorer";
import { SpotSubmitPanel } from "@/components/spot-submit-panel";
import { databaseConfigured } from "@/lib/db";
import {
  getFishingCountry,
  listFishingCountries,
  type FishingCountry,
} from "@/lib/fishing-country-queries";
import { isCountryCode, normalizeCountryCode } from "@/lib/fishing-country-submit";
import { countLabel } from "@/lib/format";
import { listFishingSpots } from "@/lib/fishing-spot-queries";
import { FISHING_SPOTS_TAG } from "@/lib/fishing-spots-cache";
import { countryHref } from "@/lib/fishing-regions";
import type { SpotListItem } from "@/lib/types";

type Params = { params: Promise<{ country: string }> };

export async function generateStaticParams() {
  if (!databaseConfigured()) return [{ country: "uk" }, { country: "fr" }];
  try {
    const countries = await listFishingCountries();
    const params = countries.map((country) => ({ country: country.code.toLowerCase() }));
    return params.length > 0 ? params : [{ country: "uk" }, { country: "fr" }];
  } catch {
    return [{ country: "uk" }, { country: "fr" }];
  }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { country } = await params;
  const code = normalizeCountryCode(country);
  if (!isCountryCode(code) || !databaseConfigured()) return { title: "Fishing spots" };
  try {
    const match = await getFishingCountry(code);
    if (!match) return { title: "Page not found" };
    return {
      title: match.name,
      description: match.description,
    };
  } catch {
    return { title: "Fishing spots" };
  }
}

function countrySummary(country: FishingCountry, spots: readonly SpotListItem[]) {
  if (country.kinds.length === 0) return `${countLabel(spots.length, "place")} on the map.`;
  const parts = country.kinds
    .map((kind) => {
      const count = spots.filter((spot) => spot.kind === kind.kind).length;
      if (count === 0) return null;
      return `${count} ${kind.label.toLowerCase()}`;
    })
    .filter(Boolean);
  if (parts.length === 0) return `${countLabel(spots.length, "place")} on the map.`;
  return `${countLabel(spots.length, "place")}: ${parts.join(", ")}.`;
}

async function CachedCountrySpots({ country }: { country: string }) {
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

  const match = await getFishingCountry(country);
  if (!match) return null;

  const spots = await listFishingSpots(match.code);
  const kindLabels = Object.fromEntries(match.kinds.map((kind) => [kind.kind, kind.label]));

  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">
            <Link href="/spots">Fishing spots</Link>
          </p>
          <h1>{match.name}</h1>
        </div>
        <p className="muted">{countrySummary(match, spots)}</p>
      </div>
      {spots.length === 0 ? (
        <section className="notice">
          <h2>No places on this map yet</h2>
          <p>Submit the first place to fish in {match.name}.</p>
        </section>
      ) : (
        <SpotsExplorer
          spots={spots}
          kindLabels={kindLabels}
          searchPlaceholder={match.searchPlaceholder}
        />
      )}
    </>
  );
}

function CountrySpotsFallback() {
  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">Fishing spots</p>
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

function SpotSubmitFallback() {
  return (
    <section className="panel spot-submit" aria-busy="true">
      <h2>Submit a place to fish</h2>
    </section>
  );
}

async function ResolvedCountrySpots({ country }: { country: string }) {
  const content = await CachedCountrySpots({ country });
  if (!content) notFound();
  return content;
}

async function CountryPageBody({ params }: Params) {
  const { country } = await params;
  const code = normalizeCountryCode(country);
  if (!isCountryCode(code)) notFound();

  return (
    <>
      <Suspense fallback={<CountrySpotsFallback />}>
        <ResolvedCountrySpots country={code} />
      </Suspense>
      <Suspense fallback={<SpotSubmitFallback />}>
        <SpotSubmitPanel defaultCountry={code} signInPath={countryHref(code)} />
      </Suspense>
    </>
  );
}

export default function CountrySpotsPage({ params }: Params) {
  return (
    <div className="page">
      <Suspense fallback={<CountrySpotsFallback />}>
        <CountryPageBody params={params} />
      </Suspense>
    </div>
  );
}
