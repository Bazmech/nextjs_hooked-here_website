"use client";

import { useEffect, useRef, useState } from "react";
import type { Layer, Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";
import type { SpotListItem } from "@/components/spots-explorer";
import {
  addMapBaseLayer,
  mapAttribution,
  supportsWebGL2,
  type MapBaseKind,
} from "@/lib/map-base-layer";

const maplibreWorkerUrl = new URL(
  "maplibre-gl/dist/maplibre-gl-worker.mjs",
  import.meta.url,
).toString();

const FALLBACK = { latitude: 46.6, longitude: 2.5 };
const framePadding: [number, number] = [36, 36];

function readTheme(): "light" | "dark" {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function spotKey(spots: readonly SpotListItem[]) {
  return spots.map((spot) => spot.id).join("|");
}

function pinClassName(kind: string) {
  if (kind === "reservoir") return "is-reservoir";
  if (kind === "public") return "is-public";
  if (kind === "private") return "is-private";
  if (kind === "federal") return "is-federal";
  if (kind === "trout-park") return "is-trout-park";
  if (kind === "night") return "is-night";
  return "";
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

type LeafletLibrary = typeof import("leaflet");

function frameSpots(map: LeafletMap, L: LeafletLibrary, spots: readonly SpotListItem[]) {
  map.invalidateSize();
  const size = map.getSize();
  if (size.x < framePadding[0] * 2 + 48 || size.y < framePadding[1] * 2 + 48) return false;
  map.fitBounds(
    L.latLngBounds(spots.map((spot) => [spot.latitude, spot.longitude] as [number, number])),
    {
      padding: framePadding,
      maxZoom: spots.length === 1 ? 13 : 9,
      animate: false,
    },
  );
  return true;
}

export default function SpotsMap({
  spots,
  selectedId,
  onSelect,
}: {
  spots: readonly SpotListItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const tileRef = useRef<Layer | null>(null);
  const baseKindRef = useRef<MapBaseKind>("vector");
  const markersRef = useRef<Marker[]>([]);
  const framedKeyRef = useRef<string | null>(null);
  const seenSelectionRef = useRef<string | null>(null);
  const spotsRef = useRef(spots);
  const selectedIdRef = useRef(selectedId);
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(0);

  useEffect(() => {
    spotsRef.current = spots;
    selectedIdRef.current = selectedId;
    onSelectRef.current = onSelect;
  }, [onSelect, selectedId, spots]);

  useEffect(() => {
    const hostEl = host.current;
    if (!hostEl) return;
    let cancelled = false;
    let observer: MutationObserver | null = null;
    let fitTimer = 0;
    let preferVector = supportsWebGL2();

    const setup = preferVector
      ? Promise.all([import("leaflet"), import("maplibre-gl"), import("@maplibre/maplibre-gl-leaflet")])
      : import("leaflet").then((L) => [L, null, null] as const);

    void setup.then(([L, maplibre, glLeaflet]) => {
      if (cancelled || !host.current) return;
      if (maplibre) maplibre.setWorkerUrl(maplibreWorkerUrl);

      const attachBase = (theme: "light" | "dark") => {
        const current = mapRef.current;
        if (!current) return;
        tileRef.current?.remove();
        const previous = baseKindRef.current;
        const next = addMapBaseLayer(current, L, theme, {
          preferVector,
          maplibreGL: glLeaflet?.maplibreGL,
        });
        tileRef.current = next.layer;
        baseKindRef.current = next.kind;
        preferVector = next.kind === "vector";
        if (previous !== next.kind) {
          current.attributionControl.removeAttribution(mapAttribution(previous));
          current.attributionControl.addAttribution(mapAttribution(next.kind));
        }
      };

      const map = L.map(host.current, {
        minZoom: 5,
        zoomAnimation: false,
        fadeAnimation: false,
      });
      mapRef.current = map;
      // setView first so Leaflet marks the map loaded; MapLibre onAdd then runs
      // inside addTo (and our try/catch) instead of later during fitBounds.
      map.setView([FALLBACK.latitude, FALLBACK.longitude], 5);
      const base = addMapBaseLayer(map, L, readTheme(), {
        preferVector,
        maplibreGL: glLeaflet?.maplibreGL,
      });
      tileRef.current = base.layer;
      baseKindRef.current = base.kind;
      preferVector = base.kind === "vector";
      map.attributionControl.addAttribution(mapAttribution(base.kind));
      const initial = spotsRef.current;
      if (initial.length > 0 && frameSpots(map, L, initial)) {
        framedKeyRef.current = spotKey(initial);
        seenSelectionRef.current = selectedIdRef.current;
      }
      fitTimer = window.setTimeout(() => {
        if (cancelled || mapRef.current !== map) return;
        map.invalidateSize();
        const pending = spotsRef.current;
        const key = spotKey(pending);
        if (pending.length > 0 && framedKeyRef.current !== key && frameSpots(map, L, pending)) {
          framedKeyRef.current = key;
          seenSelectionRef.current = selectedIdRef.current;
        }
      }, 60);
      setReady((count) => count + 1);

      observer = new MutationObserver(() => {
        if (!mapRef.current) return;
        attachBase(readTheme());
      });
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
    });

    return () => {
      cancelled = true;
      window.clearTimeout(fitTimer);
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      tileRef.current = null;
      markersRef.current = [];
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
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];

      const icon = (spot: SpotListItem, selected: boolean) => {
        const kindClass = pinClassName(spot.kind);
        return L.divIcon({
          className: "spot-pin-wrap",
          html: `<span class="spot-pin${kindClass ? ` ${kindClass}` : ""}${selected ? " is-selected" : ""}"></span>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });
      };

      let selectedMarker: Marker | null = null;
      for (const spot of spots) {
        const selected = spot.id === selectedId;
        const marker = L.marker([spot.latitude, spot.longitude], {
          icon: icon(spot, selected),
          keyboard: true,
          alt: spot.name,
        }).addTo(map);
        marker.bindPopup(escapeHtml(spot.name));
        marker.on("click", () => onSelectRef.current(spot.id));
        markersRef.current.push(marker);
        if (selected) selectedMarker = marker;
      }

      const key = spotKey(spots);
      if (spots.length > 0 && framedKeyRef.current !== key && frameSpots(map, L, spots)) {
        framedKeyRef.current = key;
        seenSelectionRef.current = selectedId;
      } else if (seenSelectionRef.current !== selectedId) {
        const selected = spots.find((spot) => spot.id === selectedId);
        if (selected) {
          map.setView([selected.latitude, selected.longitude], Math.max(map.getZoom(), 12), {
            animate: false,
          });
        } else if (spots.length > 0) {
          frameSpots(map, L, spots);
        }
        seenSelectionRef.current = selectedId;
      }
      selectedMarker?.openPopup();
    });

    return () => {
      cancelled = true;
    };
  }, [ready, selectedId, spots]);

  return <div ref={host} className="map-canvas" />;
}
