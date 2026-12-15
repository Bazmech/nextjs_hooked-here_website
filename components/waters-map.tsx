"use client";

import { useEffect, useRef, useState } from "react";
import type { Layer, Map as LeafletMap, Marker, Path } from "leaflet";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";
import type { ClubWater } from "@/lib/club-waters";

const maplibreWorkerUrl = new URL(
  "maplibre-gl/dist/maplibre-gl-worker.mjs",
  import.meta.url,
).toString();

const FALLBACK = { latitude: 53.9, longitude: -1.35 };
const framePadding: [number, number] = [36, 36];
const attribution =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

function styleUrl(theme: "light" | "dark") {
  return theme === "dark"
    ? "https://tiles.openfreemap.org/styles/dark"
    : "https://tiles.openfreemap.org/styles/liberty";
}

function readTheme(): "light" | "dark" {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function waterKey(waters: readonly ClubWater[]) {
  return waters.map((water) => water.id).join("|");
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function pointsOf(water: ClubWater): [number, number][] {
  const points: [number, number][] = [];
  for (const path of water.paths) {
    for (const point of path) points.push([point[0], point[1]]);
  }
  if (points.length === 0) points.push([water.latitude, water.longitude]);
  return points;
}

type LeafletLibrary = typeof import("leaflet");

function framePoints(map: LeafletMap, L: LeafletLibrary, points: readonly [number, number][], maxZoom: number) {
  map.invalidateSize();
  const size = map.getSize();
  if (size.x < framePadding[0] * 2 + 48 || size.y < framePadding[1] * 2 + 48) return false;
  if (points.length === 1) {
    map.setView(points[0], Math.min(maxZoom, 15), { animate: false });
    return true;
  }
  map.fitBounds(L.latLngBounds(points as [number, number][]), {
    padding: framePadding,
    maxZoom,
    animate: false,
  });
  return true;
}

function pinClass(water: ClubWater, selected: boolean) {
  const kind = water.closed ? "is-closed" : `is-${water.kind}`;
  return `spot-pin ${kind}${selected ? " is-selected" : ""}`;
}

export default function WatersMap({
  waters,
  selectedId,
  onSelect,
}: {
  waters: readonly ClubWater[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const tileRef = useRef<Layer | null>(null);
  const layersRef = useRef<Array<Path | Marker>>([]);
  const framedKeyRef = useRef<string | null>(null);
  const seenSelectionRef = useRef<string | null>(null);
  const watersRef = useRef(waters);
  const selectedIdRef = useRef(selectedId);
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(0);

  useEffect(() => {
    watersRef.current = waters;
    selectedIdRef.current = selectedId;
    onSelectRef.current = onSelect;
  }, [onSelect, selectedId, waters]);

  useEffect(() => {
    const hostEl = host.current;
    if (!hostEl) return;
    let cancelled = false;
    let observer: MutationObserver | null = null;
    let fitTimer = 0;

    void Promise.all([import("leaflet"), import("maplibre-gl"), import("@maplibre/maplibre-gl-leaflet")]).then(
      ([L, maplibre, glLeaflet]) => {
        if (cancelled || !host.current) return;
        maplibre.setWorkerUrl(maplibreWorkerUrl);
        const baseLayer = (theme: "light" | "dark") =>
          glLeaflet.maplibreGL({
            style: styleUrl(theme),
            attributionControl: false,
          });
        const map = L.map(host.current, {
          minZoom: 8,
          zoomAnimation: false,
          fadeAnimation: false,
        });
        mapRef.current = map;
        map.attributionControl.addAttribution(attribution);
        tileRef.current = baseLayer(readTheme()).addTo(map);
        const initial = watersRef.current;
        const initialPoints = initial.flatMap((water) => pointsOf(water));
        if (initialPoints.length === 0 || !framePoints(map, L, initialPoints, 11)) {
          map.setView([FALLBACK.latitude, FALLBACK.longitude], 9);
        } else {
          framedKeyRef.current = waterKey(initial);
          seenSelectionRef.current = selectedIdRef.current;
        }
        fitTimer = window.setTimeout(() => {
          if (cancelled || mapRef.current !== map) return;
          map.invalidateSize();
          const pending = watersRef.current;
          const key = waterKey(pending);
          const points = pending.flatMap((water) => pointsOf(water));
          if (points.length > 0 && framedKeyRef.current !== key && framePoints(map, L, points, 11)) {
            framedKeyRef.current = key;
            seenSelectionRef.current = selectedIdRef.current;
          }
        }, 60);
        setReady((count) => count + 1);

        observer = new MutationObserver(() => {
          const current = mapRef.current;
          if (!current) return;
          tileRef.current?.remove();
          tileRef.current = baseLayer(readTheme()).addTo(current);
        });
        observer.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["data-theme"],
        });
      },
    );

    return () => {
      cancelled = true;
      window.clearTimeout(fitTimer);
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      tileRef.current = null;
      layersRef.current = [];
      framedKeyRef.current = null;
      seenSelectionRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || ready === 0) return;
    let cancelled = false;

    void import("leaflet").then((L) => {
      if (cancelled || mapRef.current !== map) return;
      layersRef.current.forEach((layer) => layer.remove());
      layersRef.current = [];

      let selectedMarker: Marker | null = null;
      for (const water of waters) {
        const selected = water.id === selectedId;
        const lineClass = `water-line water-line-${water.kind}${selected ? " is-selected" : ""}`;
        const areaClass = `water-area water-area-${water.kind}${selected ? " is-selected" : ""}`;
        for (const path of water.paths) {
          const latLngs = path.map((point) => [point[0], point[1]] as [number, number]);
          if (latLngs.length < 2) continue;
          const shape =
            water.kind === "lake"
              ? L.polygon(latLngs, { className: areaClass, interactive: true })
              : L.polyline(latLngs, { className: lineClass, interactive: true, weight: 5 });
          shape.bindPopup(escapeHtml(water.name));
          shape.on("click", () => onSelectRef.current(water.id));
          shape.addTo(map);
          layersRef.current.push(shape);
        }

        const marker = L.marker([water.latitude, water.longitude], {
          icon: L.divIcon({
            className: "spot-pin-wrap",
            html: `<span class="${pinClass(water, selected)}"></span>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          }),
          keyboard: true,
          alt: water.name,
          zIndexOffset: selected ? 500 : 0,
        }).addTo(map);
        marker.bindPopup(escapeHtml(water.name));
        marker.on("click", () => onSelectRef.current(water.id));
        layersRef.current.push(marker);
        if (selected) selectedMarker = marker;
      }

      const key = waterKey(waters);
      const allPoints = waters.flatMap((water) => pointsOf(water));
      if (waters.length > 0 && framedKeyRef.current !== key && framePoints(map, L, allPoints, 11)) {
        framedKeyRef.current = key;
        seenSelectionRef.current = selectedId;
      } else if (seenSelectionRef.current !== selectedId) {
        const selected = waters.find((water) => water.id === selectedId);
        if (selected) framePoints(map, L, pointsOf(selected), 14);
        else if (allPoints.length > 0) framePoints(map, L, allPoints, 11);
        seenSelectionRef.current = selectedId;
      }
      selectedMarker?.openPopup();
    });

    return () => {
      cancelled = true;
    };
  }, [ready, selectedId, waters]);

  return <div ref={host} className="map-canvas" />;
}
