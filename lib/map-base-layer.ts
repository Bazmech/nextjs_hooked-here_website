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

type MapLibreLike = {
  isStyleLoaded: () => boolean;
  on: (event: "style.load" | "load", listener: () => void) => void;
  getLayer: (id: string) => unknown;
  setPaintProperty: (layer: string, name: string, value: unknown) => void;
};

type MaplibreLeafletLayer = Layer & {
  getMaplibreMap?: () => MapLibreLike;
};

/**
 * OpenFreeMap's dark style is nearly black: land, water, and roads sit within a
 * few RGB steps, labels are mid-gray, and water names are drawn in black.
 * Lift those colours to the site's dark palette so the map stays readable.
 */
const readableDarkPaint: ReadonlyArray<readonly [string, string, unknown]> = [
  ["background", "background-color", "#1a2420"],
  ["water", "fill-color", "#1e4d56"],
  ["waterway", "line-color", "#2f6d76"],
  ["water_name", "text-color", "#8fd0c8"],
  ["water_name", "text-halo-color", "#122026"],
  ["water_name", "text-halo-width", 1.4],
  ["landcover_ice_shelf", "fill-color", "#24342c"],
  ["landcover_glacier", "fill-color", "#24342c"],
  ["landuse_residential", "fill-color", "#1e2a24"],
  ["landcover_wood", "fill-color", "#24382c"],
  ["landuse_park", "fill-color", "#24382c"],
  ["building", "fill-color", "#243028"],
  ["building", "fill-outline-color", "#3d5248"],
  ["aeroway-taxiway", "line-color", "#4a5c52"],
  ["aeroway-runway-casing", "line-color", "#6a7e72"],
  ["aeroway-area", "fill-color", "#16211c"],
  ["aeroway-runway", "line-color", "#16211c"],
  ["road_area_pier", "fill-color", "#1a2420"],
  ["road_pier", "line-color", "#1a2420"],
  ["highway_path", "line-color", "#5a6e62"],
  ["highway_minor", "line-color", "#5d7266"],
  ["highway_major_casing", "line-color", "#8aa090"],
  ["highway_major_inner", "line-color", "#3d5248"],
  ["highway_major_subtle", "line-color", "#6d8276"],
  ["highway_motorway_casing", "line-color", "#a8bbae"],
  ["highway_motorway_inner", "line-color", "#4a5e54"],
  ["highway_motorway_subtle", "line-color", "#6d8276"],
  ["railway_transit", "line-color", "#6d8276"],
  ["railway_transit_dashline", "line-color", "#1a2420"],
  ["railway_minor", "line-color", "#6d8276"],
  ["railway_minor_dashline", "line-color", "#1a2420"],
  ["railway", "line-color", "#6d8276"],
  ["railway_dashline", "line-color", "#1a2420"],
  ["highway_name_other", "text-color", "#e7efe4"],
  ["highway_name_other", "text-halo-color", "#101614"],
  ["highway_name_other", "text-halo-width", 1.5],
  ["highway_name_motorway", "text-color", "#e7efe4"],
  ["boundary_state", "line-color", "#7d9486"],
  ["boundary_country_z0-4", "line-color", "#8aa090"],
  ["boundary_country_z5-", "line-color", "#8aa090"],
  ["place_other", "text-color", "#d5e0d4"],
  ["place_other", "text-halo-color", "#101614"],
  ["place_other", "text-halo-width", 1.4],
  ["place_suburb", "text-color", "#d5e0d4"],
  ["place_suburb", "text-halo-color", "#101614"],
  ["place_suburb", "text-halo-width", 1.4],
  ["place_village", "text-color", "#e7efe4"],
  ["place_village", "text-halo-color", "#101614"],
  ["place_village", "text-halo-width", 1.4],
  ["place_town", "text-color", "#e7efe4"],
  ["place_town", "text-halo-color", "#101614"],
  ["place_town", "text-halo-width", 1.4],
  ["place_city", "text-color", "#e7efe4"],
  ["place_city", "text-halo-color", "#101614"],
  ["place_city", "text-halo-width", 1.4],
  ["place_city_large", "text-color", "#f3efe4"],
  ["place_city_large", "text-halo-color", "#101614"],
  ["place_city_large", "text-halo-width", 1.6],
  ["place_state", "text-color", "#d5e0d4"],
  ["place_state", "text-halo-color", "#101614"],
  ["place_state", "text-halo-width", 1.4],
  ["place_country_other", "text-color", "#e7efe4"],
  ["place_country_other", "text-halo-color", "#101614"],
  ["place_country_minor", "text-color", "#e7efe4"],
  ["place_country_minor", "text-halo-color", "#101614"],
  ["place_country_major", "text-color", "#f3efe4"],
  ["place_country_major", "text-halo-color", "#101614"],
];

function paintLayer(map: MapLibreLike, layer: string, name: string, value: unknown) {
  if (!map.getLayer(layer)) return;
  try {
    map.setPaintProperty(layer, name, value);
  } catch {
    // Style still loading, or this layer does not use that paint property.
  }
}

export function applyReadableDarkStyle(map: MapLibreLike) {
  const apply = () => {
    for (const [layer, name, value] of readableDarkPaint) {
      paintLayer(map, layer, name, value);
    }
  };
  apply();
  map.on("style.load", apply);
  map.on("load", apply);
}

function markBaseKind(map: LeafletMap, kind: MapBaseKind) {
  map.getContainer().classList.toggle("is-raster-base", kind === "raster");
}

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
      if (theme === "dark") {
        const glMap = (layer as MaplibreLeafletLayer).getMaplibreMap?.();
        if (glMap) applyReadableDarkStyle(glMap);
      }
      markBaseKind(map, "vector");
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
  markBaseKind(map, "raster");
  return { layer, kind: "raster" };
}
