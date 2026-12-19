"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import "maplibre-gl/dist/maplibre-gl.css";

const maplibreWorkerUrl = new URL(
  "maplibre-gl/dist/maplibre-gl-worker.mjs",
  import.meta.url,
).toString();

export type GlobeCountry = {
  iso3: string;
  name: string;
  href: string;
};

function readTheme(): "light" | "dark" {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function globePaint(theme: "light" | "dark") {
  if (theme === "dark") {
    return {
      ocean: "#1e4d56",
      land: "#2a3a32",
      line: "#8aa090",
      enabled: "#e0b15a",
      enabledLine: "#f4e4c4",
    };
  }
  return {
    ocean: "#5a9ba8",
    land: "#dce8d0",
    line: "#8fa87c",
    enabled: "#a9782f",
    enabledLine: "#fffaf1",
  };
}

export default function SpotsGlobe({ countries }: { countries: readonly GlobeCountry[] }) {
  const host = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const enabledKey = countries.map((country) => country.iso3).join("|");

  useEffect(() => {
    const node = host.current;
    if (!node) return;

    let cancelled = false;
    let frame = 0;
    let map: import("maplibre-gl").Map | null = null;
    const enabled = new Map(countries.map((country) => [country.iso3, country]));

    async function start() {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !node) return;
      maplibre.setWorkerUrl(maplibreWorkerUrl);

      const theme = readTheme();
      const paint = globePaint(theme);
      map = new maplibre.Map({
        container: node,
        style: {
          version: 8,
          sources: {},
          layers: [
            {
              id: "ocean",
              type: "background",
              paint: { "background-color": paint.ocean },
            },
          ],
        },
        center: [8, 28],
        zoom: 1.35,
        minZoom: 1.3,
        maxZoom: 3.1,
        attributionControl: false,
        dragRotate: true,
      });
      map.on("load", async () => {
        if (!map || cancelled) return;
        map.setProjection({ type: "globe" });
        const response = await fetch("/geo/countries.geo.json");
        const geojson = await response.json();
        if (!map || cancelled) return;
        for (const feature of geojson.features ?? []) {
          feature.properties = { ...(feature.properties ?? {}), iso3: String(feature.id ?? "") };
        }

        map.addSource("countries", { type: "geojson", data: geojson });
        map.addLayer({
          id: "country-fill",
          type: "fill",
          source: "countries",
          paint: {
            "fill-color": [
              "case",
              ["in", ["get", "iso3"], ["literal", [...enabled.keys()]]],
              paint.enabled,
              paint.land,
            ],
            "fill-opacity": 0.92,
          },
        });
        map.addLayer({
          id: "country-line",
          type: "line",
          source: "countries",
          paint: {
            "line-color": [
              "case",
              ["in", ["get", "iso3"], ["literal", [...enabled.keys()]]],
              paint.enabledLine,
              paint.line,
            ],
            "line-width": 0.8,
          },
        });

        map.on("mouseenter", "country-fill", (event) => {
          const iso3 = String(event.features?.[0]?.properties?.iso3 ?? event.features?.[0]?.id ?? "");
          map!.getCanvas().style.cursor = enabled.has(iso3) ? "pointer" : "";
        });
        map.on("mouseleave", "country-fill", () => {
          map!.getCanvas().style.cursor = "";
        });
        map.on("click", "country-fill", (event) => {
          const iso3 = String(event.features?.[0]?.properties?.iso3 ?? event.features?.[0]?.id ?? "");
          const match = enabled.get(iso3);
          if (match) router.push(match.href);
        });

        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let hovering = false;
        const canvas = map.getCanvas();
        canvas.addEventListener("pointerenter", () => {
          hovering = true;
        });
        canvas.addEventListener("pointerleave", () => {
          hovering = false;
        });
        if (!reduce) {
          const spin = () => {
            if (!map || cancelled) return;
            if (!hovering && !map.isMoving()) {
              const center = map.getCenter();
              map.setCenter([center.lng + 0.08, center.lat]);
            }
            frame = window.requestAnimationFrame(spin);
          };
          frame = window.requestAnimationFrame(spin);
        }
      });
    }

    void start();
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      map?.remove();
    };
  }, [countries, enabledKey, router]);

  return (
    <div className="spots-globe">
      <div ref={host} className="spots-globe-canvas" role="img" aria-label="Globe of fishing countries" />
      <p className="muted">Drag to spin the globe. Highlighted countries open their maps.</p>
      <ul className="spots-globe-links">
        {countries.map((country) => (
          <li key={country.iso3}>
            <a href={country.href}>{country.name}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
