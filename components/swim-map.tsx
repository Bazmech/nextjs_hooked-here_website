"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker, TileLayer } from "leaflet";

export type MapPoint = {
  id: string;
  latitude: number;
  longitude: number;
  title: string | null;
};

const UK = { latitude: 52.8, longitude: -1.5 };
const attribution =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

function tileUrl(theme: "light" | "dark") {
  return theme === "dark"
    ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
    : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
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
  const tileRef = useRef<TileLayer | null>(null);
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

    void import("leaflet").then((L) => {
      if (cancelled || !host.current) return;
      const map = L.map(host.current, { scrollWheelZoom: false });
      mapRef.current = map;
      const tiles = L.tileLayer(tileUrl(readTheme()), {
        subdomains: "abcd",
        maxZoom: 19,
        attribution,
      }).addTo(map);
      tileRef.current = tiles;
      map.setView([UK.latitude, UK.longitude], 6);
      window.setTimeout(() => map.invalidateSize(), 60);
      setReady((count) => count + 1);
    });

    const observer = new MutationObserver(() => {
      const map = mapRef.current;
      if (!map) return;
      void import("leaflet").then((L) => {
        tileRef.current?.remove();
        tileRef.current = L.tileLayer(tileUrl(readTheme()), {
          subdomains: "abcd",
          maxZoom: 19,
          attribution,
        }).addTo(map);
      });
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      cancelled = true;
      observer.disconnect();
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
          map.panTo([value.latitude, value.longitude]);
          if (map.getZoom() < 12) map.setZoom(14);
        }
        return;
      }

      points.forEach((point) => {
        const marker = L.marker([point.latitude, point.longitude], {
          icon: icon(point.id === selectedId),
          keyboard: true,
          alt: point.title || "Catch photograph",
        }).addTo(map);
        marker.bindPopup(point.title || "Untitled photograph");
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
