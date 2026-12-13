"use client";

import { useEffect, useRef, useState } from "react";
import type { Layer, Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import "maplibre-gl/dist/maplibre-gl.css";

const maplibreWorkerUrl = new URL(
  "maplibre-gl/dist/maplibre-gl-worker.mjs",
  import.meta.url,
).toString();

export type MapPoint = {
  id: string;
  latitude: number;
  longitude: number;
  title: string | null;
};

const UK = { latitude: 52.8, longitude: -1.5 };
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

export default function SwimMap({
  mode,
  points = [],
  value = null,
  onChange,
  selectedId = null,
  onSelect,
}: {
  mode: "pick" | "show";
  points?: MapPoint[];
  value?: { latitude: number; longitude: number } | null;
  onChange?: (value: { latitude: number; longitude: number }) => void;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const tileRef = useRef<Layer | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const fittedRef = useRef(false);
  const onChangeRef = useRef(onChange);
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(0);

  useEffect(() => {
    onChangeRef.current = onChange;
    onSelectRef.current = onSelect;
  }, [onChange, onSelect]);

  useEffect(() => {
    const hostEl = host.current;
    if (!hostEl) return;
    let cancelled = false;
    let observer: MutationObserver | null = null;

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
          scrollWheelZoom: false,
          minZoom: 1,
          zoomAnimation: false,
          fadeAnimation: false,
        });
        mapRef.current = map;
        map.attributionControl.addAttribution(attribution);
        tileRef.current = baseLayer(readTheme()).addTo(map);
        map.setView([UK.latitude, UK.longitude], 6);
        window.setTimeout(() => map.invalidateSize(), 60);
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
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      tileRef.current = null;
      markersRef.current = [];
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
      map.off("click");

      const icon = (selected: boolean) =>
        L.divIcon({
          className: "swim-pin-wrap",
          html: `<span class="swim-pin${selected ? " is-selected" : ""}"></span>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });

      if (mode === "pick") {
        map.on("click", (event) => {
          onChangeRef.current?.({
            latitude: event.latlng.lat,
            longitude: event.latlng.lng,
          });
        });
        if (value) {
          const marker = L.marker([value.latitude, value.longitude], {
            draggable: true,
            icon: icon(true),
            alt: "Chosen swim",
          }).addTo(map);
          marker.on("dragend", () => {
            const next = marker.getLatLng();
            onChangeRef.current?.({ latitude: next.lat, longitude: next.lng });
          });
          markersRef.current.push(marker);
          const nextZoom = map.getZoom() < 12 ? 14 : map.getZoom();
          map.setView([value.latitude, value.longitude], nextZoom, { animate: false });
        }
        return;
      }

      points.forEach((point) => {
        const title = point.title?.trim() || "";
        const marker = L.marker([point.latitude, point.longitude], {
          icon: icon(point.id === selectedId),
          keyboard: true,
          alt: title || "Catch photograph",
        }).addTo(map);
        if (title) marker.bindPopup(title);
        marker.on("click", () => onSelectRef.current?.(point.id));
        markersRef.current.push(marker);
      });

      const selected = points.find((point) => point.id === selectedId);
      if (selected) {
        map.panTo([selected.latitude, selected.longitude]);
        return;
      }
      if (!fittedRef.current && points.length === 1) {
        map.setView([points[0].latitude, points[0].longitude], 13);
        fittedRef.current = true;
      } else if (!fittedRef.current && points.length > 1) {
        map.fitBounds(
          L.latLngBounds(points.map((point) => [point.latitude, point.longitude] as [number, number])).pad(0.3),
        );
        fittedRef.current = true;
      }
    });

    return () => {
      cancelled = true;
    };
  }, [mode, points, ready, selectedId, value]);

  return <div ref={host} className="map-canvas" />;
}
