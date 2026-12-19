"use client";

import dynamic from "next/dynamic";
import type { GlobeCountry } from "@/components/spots-globe";

const SpotsGlobe = dynamic(() => import("@/components/spots-globe"), {
  ssr: false,
  loading: () => <div className="spots-globe-canvas">Opening the globe…</div>,
});

export function SpotsGlobePanel({ countries }: { countries: readonly GlobeCountry[] }) {
  return <SpotsGlobe countries={countries} />;
}
