import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { WatersExplorer } from "@/components/waters-explorer";
import { watersForClub } from "@/lib/leeds-dasa-waters";
import { findClub, fishingClubs } from "@/lib/clubs";
import { countLabel, websiteHost } from "@/lib/format";

type ClubPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return fishingClubs.map((club) => ({ slug: club.slug }));
}

export async function generateMetadata({ params }: ClubPageProps): Promise<Metadata> {
  const { slug } = await params;
  const club = findClub(slug);
  if (!club) return { title: "Club" };
  return {
    title: club.name,
    description: `${club.summary} Lakes, river stretches, and canal stretches from their A to Z.`,
  };
}

async function CachedClub({ slug }: { slug: string }) {
  "use cache";
  cacheLife("max");

  const club = findClub(slug);
  const waters = watersForClub(slug);
  if (!club || !waters) notFound();

  const lakes = waters.filter((water) => water.kind === "lake").length;
  const rivers = waters.filter((water) => water.kind === "river").length;
  const canals = waters.filter((water) => water.kind === "canal").length;
  const site = websiteHost(club.websiteUrl);

  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">
            <Link href="/clubs">Clubs</Link>
          </p>
          <h1>{club.name}</h1>
          <p className="lede">
            {club.summary} Lengths follow the club&apos;s own notes, drawn along the river, the canal, or the lake
            outline.
          </p>
        </div>
      </div>
      <p className="place-line">
        <span>{club.address}</span>
        <a className="place-link" href={club.websiteUrl} target="_blank" rel="noopener noreferrer">
          {site}
        </a>
        <a className="place-link" href={club.watersUrl} target="_blank" rel="noopener noreferrer">
          Waters A to Z
        </a>
      </p>
      <p className="muted">
        {countLabel(lakes, "lake")} · {countLabel(rivers, "river stretch", "river stretches")} ·{" "}
        {countLabel(canals, "canal stretch", "canal stretches")}
      </p>
      <WatersExplorer waters={waters} />
    </>
  );
}

function ClubFallback() {
  return (
    <>
      <div className="section-head">
        <div>
          <p className="kicker">Clubs</p>
          <h1>Club</h1>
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

async function ClubContent({ params }: ClubPageProps) {
  const { slug } = await params;
  if (!findClub(slug) || !watersForClub(slug)) notFound();
  return <CachedClub slug={slug} />;
}

export default function ClubPage({ params }: ClubPageProps) {
  return (
    <div className="page">
      <Suspense fallback={<ClubFallback />}>
        <ClubContent params={params} />
      </Suspense>
    </div>
  );
}
