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
// Closest a log may open. Spread-out pins zoom out from here so every pin stays on screen.
const logViewMaxZoom = 16;
// Keeps the pin, including its halo, inside the frame edge.
const logViewPadding: [number, number] = [36, 36];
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

type LeafletLibrary = typeof import("leaflet");

function pointFrameKey(points: MapPoint[]) {
  return points
    .map((point) => `${point.id}:${point.latitude.toFixed(5)}:${point.longitude.toFixed(5)}`)
    .join("|");
}

function frameLogPins(map: LeafletMap, L: LeafletLibrary, points: MapPoint[]) {
  map.invalidateSize();
  const size = map.getSize();
  if (size.x < logViewPadding[0] * 2 + 48 || size.y < logViewPadding[1] * 2 + 48) return false;
  map.fitBounds(
    L.latLngBounds(points.map((point) => [point.latitude, point.longitude] as [number, number])),
    {
      padding: logViewPadding,
      maxZoom: logViewMaxZoom,
      animate: false,
    },
  );
  return true;
}

function centersWithoutClipping(
  map: LeafletMap,
  L: LeafletLibrary,
  points: MapPoint[],
  selected: MapPoint,
) {
  const zoom = map.getZoom();
  const size = map.getSize();
  const halfX = size.x / 2;
  const halfY = size.y / 2;
  if (halfX <= logViewPadding[0] || halfY <= logViewPadding[1]) return false;
  const center = map.project([selected.latitude, selected.longitude], zoom);
  const view = L.bounds(
    [center.x - halfX + logViewPadding[0], center.y - halfY + logViewPadding[1]],
    [center.x + halfX - logViewPadding[0], center.y + halfY - logViewPadding[1]],
  );
  return points.every((point) => view.contains(map.project([point.latitude, point.longitude], zoom)));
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
  const framedKeyRef = useRef<string | null>(null);
  const seenSelectionRef = useRef<string | null>(null);
  const pointsRef = useRef(points);
  const selectedIdRef = useRef(selectedId);
  const onChangeRef = useRef(onChange);
  const onSelectRef = useRef(onSelect);
  const [ready, setReady] = useState(0);

  useEffect(() => {
    onChangeRef.current = onChange;
    onSelectRef.current = onSelect;
    pointsRef.current = points;
    selectedIdRef.current = selectedId;
  }, [onChange, onSelect, points, selectedId]);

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
          scrollWheelZoom: false,
          minZoom: 1,
          zoomAnimation: false,
          fadeAnimation: false,
        });
        mapRef.current = map;
        map.attributionControl.addAttribution(attribution);
        tileRef.current = baseLayer(readTheme()).addTo(map);
        const initialPoints = pointsRef.current;
        if (initialPoints.length > 0 && frameLogPins(map, L, initialPoints)) {
          framedKeyRef.current = pointFrameKey(initialPoints);
          seenSelectionRef.current = selectedIdRef.current;
        } else {
          map.setView([UK.latitude, UK.longitude], 6);
        }
        fitTimer = window.setTimeout(() => {
          const current = mapRef.current;
          if (!current || cancelled) return;
          const before = current.getSize();
          current.invalidateSize();
          const after = current.getSize();
          const pending = pointsRef.current;
          if (pending.length === 0) return;
          const key = pointFrameKey(pending);
          const sizeChanged = before.x !== after.x || before.y !== after.y;
          if ((framedKeyRef.current !== key || sizeChanged) && frameLogPins(current, L, pending)) {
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
      markersRef.current = [];
      framedKeyRef.current = null;
      seenSelectionRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || ready === 0) return;
    let cancelled = false;
    let retry = 0;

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

      const frameKey = pointFrameKey(points);
      const selected = points.find((point) => point.id === selectedId);
      if (points.length > 0 && framedKeyRef.current !== frameKey) {
        const apply = () => {
          if (cancelled || mapRef.current !== map || framedKeyRef.current === frameKey) return;
          if (!frameLogPins(map, L, points)) return;
          framedKeyRef.current = frameKey;
          seenSelectionRef.current = selectedId;
        };
        apply();
        if (framedKeyRef.current !== frameKey) retry = window.setTimeout(apply, 60);
      } else if (
        selected &&
        seenSelectionRef.current !== selected.id &&
        centersWithoutClipping(map, L, points, selected)
      ) {
        map.panTo([selected.latitude, selected.longitude], { animate: false });
      }
      if (framedKeyRef.current === frameKey) seenSelectionRef.current = selectedId;
    });

    return () => {
      cancelled = true;
      window.clearTimeout(retry);
    };
  }, [mode, points, ready, selectedId, value]);

  return <div ref={host} className="map-canvas" />;
}
