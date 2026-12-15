import type { Layer, Map as LeafletMap } from "leaflet";

export type MapTheme = "light" | "dark";
export type MapBaseKind = "vector" | "raster";

export const vectorAttribution =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

export const rasterAttribution =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

/** OpenFreeMap vector styles for MapLibre. */
export function vectorStyleUrl(theme: MapTheme) {
  return theme === "dark"
    ? "https://tiles.openfreemap.org/styles/dark"
    : "https://tiles.openfreemap.org/styles/liberty";
}

/**
 * Raster fallback when WebGL2 is unavailable. OpenFreeMap is vector-only, so
 * this path uses OSM's public tiles for the rare no-GPU case only.
 * Theme is unused: OSM does not publish a matching dark raster style.
 */
export function rasterTileUrl(_theme?: MapTheme) {
  void _theme;
  return "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
}

export function mapAttribution(kind: MapBaseKind) {
  return kind === "vector" ? vectorAttribution : rasterAttribution;
}

/** Probe once; release the context so we do not burn a scarce WebGL slot. */
export function supportsWebGL2(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

type LeafletLibrary = typeof import("leaflet");
type MaplibreGlLeaflet = typeof import("@maplibre/maplibre-gl-leaflet");

/**
 * Prefer OpenFreeMap via MapLibre. If WebGL2 is missing or MapLibre throws
 * while attaching, fall back to OSM raster tiles so pins still have a map.
 */
export function addMapBaseLayer(
  map: LeafletMap,
  L: LeafletLibrary,
  theme: MapTheme,
  options: {
    preferVector: boolean;
    maplibreGL?: MaplibreGlLeaflet["maplibreGL"];
  },
): { layer: Layer; kind: MapBaseKind } {
  if (options.preferVector && options.maplibreGL) {
    let layer: Layer | undefined;
    try {
      layer = options.maplibreGL({
        style: vectorStyleUrl(theme),
        attributionControl: false,
      });
      layer.addTo(map);
      return { layer, kind: "vector" };
    } catch {
      // GPUInitializationError (and similar). Leaflet may have half-attached the layer.
      try {
        layer?.remove();
      } catch {
        // Already gone.
      }
    }
  }

  const layer = L.tileLayer(rasterTileUrl(theme), {
    maxZoom: 19,
    attribution: "",
  }).addTo(map);
  return { layer, kind: "raster" };
}
