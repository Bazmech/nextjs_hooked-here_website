import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { SpotsExplorer, type SpotListItem } from "@/components/spots-explorer";
import { fishingClubs } from "@/lib/clubs";

export const metadata: Metadata = {
  title: "Clubs",
  description: "Angling clubs, with a map of the waters a member can fish.",
};

const clubSpots: readonly SpotListItem[] = fishingClubs.map((club) => ({
  id: club.slug,
  name: club.name,
  latitude: club.latitude,
  longitude: club.longitude,
  kind: "club",
  note: `${club.area}. ${club.summary}`,
  websiteUrl: club.websiteUrl,
  href: `/clubs/${club.slug}`,
}));

async function CachedClubs() {
  "use cache";
  cacheLife("max");

  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">Directory</p>
          <h1>Clubs</h1>
        </div>
        <p className="lede">Angling clubs, and the waters a member can fish.</p>
      </div>
      <SpotsExplorer
        spots={clubSpots}
        kindLabels={{ club: "Club" }}
        searchPlaceholder="Leeds and District…"
        mapLabel="Map of clubs"
      />
    </>
  );
}

function ClubsFallback() {
  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">Directory</p>
          <h1>Clubs</h1>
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

export default function ClubsPage() {
  return (
    <div className="page">
      <Suspense fallback={<ClubsFallback />}>
        <CachedClubs />
      </Suspense>
    </div>
  );
}
