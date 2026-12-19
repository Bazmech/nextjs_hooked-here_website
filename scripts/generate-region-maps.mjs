import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const VIEW_W = 220;
const VIEW_H = 280;
const PAD = 16;

const worldSource = readFileSync(join(root, "lib/world-countries.ts"), "utf8");
const worldCountries = [...worldSource.matchAll(/"code": "([A-Z]{2})"[\s\S]*?"iso3": "([A-Z]{3})"/g)].map(
  (match) => ({ code: match[1], iso3: match[2] }),
);

const geo = JSON.parse(readFileSync(join(root, "scripts/data/ne_50m_admin_0_countries.geojson"), "utf8"));

function featureIso(feature) {
  for (const key of [
    feature.properties.ISO_A3_EH,
    feature.properties.ADM0_A3,
    feature.properties.ISO_A3,
    feature.properties.GU_A3,
  ]) {
    if (key && key !== "-99") return key;
  }
  return null;
}

const featuresByIso = new Map();
for (const feature of geo.features) {
  const iso = featureIso(feature);
  if (iso && !featuresByIso.has(iso)) featuresByIso.set(iso, feature);
}

function polygonsOf(geometry) {
  if (!geometry) return [];
  if (geometry.type === "Polygon") return [geometry.coordinates];
  if (geometry.type === "MultiPolygon") return geometry.coordinates;
  return [];
}

function ringArea(ring) {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  }
  return Math.abs(area / 2);
}

function ringCentroid(ring) {
  let x = 0;
  let y = 0;
  let count = 0;
  for (const [lon, lat] of ring) {
    x += lon;
    y += lat;
    count += 1;
  }
  return count ? [x / count, y / count] : [0, 0];
}

function boundsOf(rings) {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  for (const ring of rings) {
    for (const [lon, lat] of ring) {
      if (lon < minLon) minLon = lon;
      if (lat < minLat) minLat = lat;
      if (lon > maxLon) maxLon = lon;
      if (lat > maxLat) maxLat = lat;
    }
  }
  return { minLon, minLat, maxLon, maxLat };
}

function shiftAntimeridian(lon, enabled) {
  return enabled && lon < 0 ? lon + 360 : lon;
}

function needsAntimeridianShift(rings) {
  if (rings.length === 0) return false;
  const bounds = boundsOf(rings);
  return bounds.maxLon - bounds.minLon > 180;
}

function unwrapRing(ring) {
  if (ring.length === 0) return ring;
  const unwrapped = [ring[0].slice()];
  for (let i = 1; i < ring.length; i += 1) {
    let lon = ring[i][0];
    const prev = unwrapped[i - 1][0];
    while (lon - prev > 180) lon -= 360;
    while (prev - lon > 180) lon += 360;
    unwrapped.push([lon, ring[i][1]]);
  }
  return unwrapped;
}

function mapRing(ring, shift) {
  return unwrapRing(ring).map(([lon, lat]) => [shiftAntimeridian(lon, shift), lat]);
}

function outerRings(feature, shift) {
  return polygonsOf(feature.geometry)
    .map((polygon) => mapRing(polygon[0] ?? [], shift))
    .filter((ring) => ring.length >= 3);
}

function frenchGuianaFeature() {
  const france = featuresByIso.get("FRA");
  if (!france) return null;
  const polygons = polygonsOf(france.geometry).filter((polygon) => {
    const [lon, lat] = ringCentroid(polygon[0] ?? []);
    return lon > -55.5 && lon < -51 && lat > 2 && lat < 6.2;
  });
  if (polygons.length === 0) return null;
  return {
    properties: { ADM0_A3: "GUF" },
    geometry: { type: "MultiPolygon", coordinates: polygons },
  };
}

const guiana = frenchGuianaFeature();
if (guiana) featuresByIso.set("GUF", guiana);

function clusterRings(rings) {
  if (rings.length <= 1) return rings;
  const ranked = rings
    .map((ring) => ({ ring, area: ringArea(ring), centroid: ringCentroid(ring) }))
    .sort((a, b) => b.area - a.area);
  const primary = ranked[0];
  const kept = [primary.ring];
  const pending = ranked.slice(1).filter((item) => item.area >= primary.area * 0.008);
  const gap = 6.5;
  let grew = true;
  while (grew) {
    grew = false;
    const clusterBounds = boundsOf(kept);
    for (let i = pending.length - 1; i >= 0; i -= 1) {
      const item = pending[i];
      const near =
        item.centroid[0] >= clusterBounds.minLon - gap &&
        item.centroid[0] <= clusterBounds.maxLon + gap &&
        item.centroid[1] >= clusterBounds.minLat - gap &&
        item.centroid[1] <= clusterBounds.maxLat + gap;
      if (!near) continue;
      kept.push(item.ring);
      pending.splice(i, 1);
      grew = true;
    }
  }
  return kept;
}

function expandBounds(bounds) {
  const lonSpan = Math.max(bounds.maxLon - bounds.minLon, 0.4);
  const latSpan = Math.max(bounds.maxLat - bounds.minLat, 0.4);
  const lonPad = Math.max(lonSpan * 0.32, 1.15);
  const latPad = Math.max(latSpan * 0.32, 1.15);
  return {
    minLon: bounds.minLon - lonPad,
    minLat: bounds.minLat - latPad,
    maxLon: bounds.maxLon + lonPad,
    maxLat: bounds.maxLat + latPad,
  };
}

function intersects(a, b) {
  return a.minLon <= b.maxLon && a.maxLon >= b.minLon && a.minLat <= b.maxLat && a.maxLat >= b.minLat;
}

function makeProjector(bounds) {
  const midLat = (bounds.minLat + bounds.maxLat) / 2;
  const kx = Math.max(0.18, Math.cos((midLat * Math.PI) / 180));
  const minX = bounds.minLon * kx;
  const maxX = bounds.maxLon * kx;
  const minY = -bounds.maxLat;
  const maxY = -bounds.minLat;
  const spanX = Math.max(maxX - minX, 0.01);
  const spanY = Math.max(maxY - minY, 0.01);
  const scale = Math.min((VIEW_W - PAD * 2) / spanX, (VIEW_H - PAD * 2) / spanY);
  const offsetX = (VIEW_W - spanX * scale) / 2;
  const offsetY = (VIEW_H - spanY * scale) / 2;
  return ([lon, lat]) => [
    offsetX + (lon * kx - minX) * scale,
    offsetY + (-lat - minY) * scale,
  ];
}

function perpendicularDistance(point, start, end) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  if (dx === 0 && dy === 0) return Math.hypot(point[0] - start[0], point[1] - start[1]);
  const t = ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / (dx * dx + dy * dy);
  return Math.hypot(point[0] - (start[0] + t * dx), point[1] - (start[1] + t * dy));
}

function douglasPeucker(points, epsilon) {
  if (points.length <= 2) return points;
  let maxDist = 0;
  let index = 0;
  const last = points.length - 1;
  for (let i = 1; i < last; i += 1) {
    const dist = perpendicularDistance(points[i], points[0], points[last]);
    if (dist > maxDist) {
      index = i;
      maxDist = dist;
    }
  }
  if (maxDist > epsilon) {
    const left = douglasPeucker(points.slice(0, index + 1), epsilon);
    const right = douglasPeucker(points.slice(index), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [points[0], points[last]];
}

function simplifyRing(points, epsilon) {
  if (points.length < 4) return points;
  const closed =
    points[0][0] === points[points.length - 1][0] && points[0][1] === points[points.length - 1][1];
  const open = closed ? points.slice(0, -1) : points.slice();
  const simplified = douglasPeucker(open.concat([open[0]]), epsilon);
  if (simplified.length < 4) return points;
  return simplified;
}

function pathFromRings(rings) {
  return rings
    .map((ring) => {
      const [first, ...rest] = ring;
      return `M ${first[0].toFixed(1)} ${first[1].toFixed(1)} ${rest
        .map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(" ")} Z`;
    })
    .join(" ");
}

function pointInRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > point[1] !== yj > point[1] &&
      point[0] < ((xj - xi) * (point[1] - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function insideLand(point, rings) {
  return rings.some((ring) => pointInRing(point, ring));
}

function wellInside(point, rings) {
  const inset = 2.4;
  return [
    [0, 0],
    [inset, 0],
    [-inset, 0],
    [0, inset],
    [0, -inset],
  ].every(([dx, dy]) => insideLand([point[0] + dx, point[1] + dy], rings));
}

function placePins(rings) {
  const candidates = [];
  for (const ring of rings) {
    const bounds = boundsOf([ring]);
    for (let row = 1; row <= 8; row += 1) {
      for (let col = 1; col <= 7; col += 1) {
        const point = [
          bounds.minLon + ((bounds.maxLon - bounds.minLon) * col) / 8,
          bounds.minLat + ((bounds.maxLat - bounds.minLat) * row) / 9,
        ];
        if (wellInside(point, rings)) candidates.push(point);
      }
    }
  }
  if (candidates.length === 0) {
    for (const ring of rings) {
      const centre = ringCentroid(ring);
      if (insideLand(centre, rings)) candidates.push(centre);
    }
  }
  if (candidates.length === 0) candidates.push(ringCentroid(rings[0]));
  const pins = [];
  const pool = candidates.slice();
  while (pins.length < Math.min(5, pool.length)) {
    let bestIndex = 0;
    let bestScore = -1;
    for (let i = 0; i < pool.length; i += 1) {
      const score =
        pins.length === 0
          ? ringArea(rings[0])
          : Math.min(...pins.map((pin) => Math.hypot(pin[0] - pool[i][0], pin[1] - pool[i][1])));
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    pins.push(pool.splice(bestIndex, 1)[0]);
  }
  return pins;
}

function projectRings(rings, project, epsilon) {
  return rings
    .map((ring) => simplifyRing(ring.map(project), epsilon))
    .filter((ring) => ring.length >= 4);
}

function svgFor(code, iso3) {
  const feature = featuresByIso.get(iso3);
  if (!feature) return null;

  const rawRings = polygonsOf(feature.geometry).map((polygon) => polygon[0] ?? []);
  const shift = needsAntimeridianShift(rawRings);
  const countryRings = clusterRings(outerRings(feature, shift));
  if (countryRings.length === 0) return null;

  const frame = expandBounds(boundsOf(countryRings));
  const project = makeProjector(frame);
  const land = projectRings(countryRings, project, 0.45);
  if (land.length === 0) return null;

  const neighbours = [];
  for (const other of geo.features) {
    if (featureIso(other) === iso3) continue;
    const otherRaw = polygonsOf(other.geometry).map((polygon) => polygon[0] ?? []);
    const otherShift = shift || needsAntimeridianShift(otherRaw);
    const otherRings = clusterRings(outerRings(other, otherShift));
    if (otherRings.length === 0) continue;
    const otherBounds = boundsOf(otherRings);
    if (!intersects(frame, otherBounds)) continue;
    const projected = projectRings(otherRings, project, 0.9).filter((ring) => {
      const projectedBounds = boundsOf([ring]);
      return projectedBounds.maxLon - projectedBounds.minLon < VIEW_W * 0.92;
    });
    if (projected.length === 0) continue;
    const centroid = ringCentroid(otherRings[0]);
    const distance = Math.hypot(
      centroid[0] - (frame.minLon + frame.maxLon) / 2,
      centroid[1] - (frame.minLat + frame.maxLat) / 2,
    );
    neighbours.push({ projected, distance });
  }
  neighbours.sort((a, b) => a.distance - b.distance);

  const pins = placePins(land).map((point, index) => ({
    x: point[0],
    y: point[1],
    accent: index === 2,
  }));

  const neighbourPaths = neighbours
    .slice(0, 10)
    .map((item) => `<path fill="#a7bf96" opacity="0.46" d="${pathFromRings(item.projected)}" />`)
    .join("");
  const landPath = pathFromRings(land);
  const pinMarkup = pins
    .map((pin, index) => {
      const delay = 140 + index * 70;
      const halo = pin.accent
        ? `<circle cx="${pin.x.toFixed(1)}" cy="${pin.y.toFixed(1)}" r="9" fill="#a9782f" opacity="0.28" />`
        : "";
      return `<g class="pin" style="animation-delay:${delay}ms">${halo}<circle cx="${pin.x.toFixed(1)}" cy="${pin.y.toFixed(1)}" r="${
        pin.accent ? 5 : 4.2
      }" fill="${pin.accent ? "#a9782f" : "#2f5d3a"}" stroke="#fffaf1" stroke-width="1.8" /></g>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="${code}-sea" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#8fc4ce" />
      <stop offset="45%" stop-color="#5a9ba8" />
      <stop offset="100%" stop-color="#1e4d56" />
    </linearGradient>
    <linearGradient id="${code}-land" x1="20%" y1="5%" x2="80%" y2="95%">
      <stop offset="0%" stop-color="#dce8d0" />
      <stop offset="52%" stop-color="#b7c9a6" />
      <stop offset="100%" stop-color="#8fa87c" />
    </linearGradient>
    <pattern id="${code}-grain" width="4" height="4" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r="0.28" fill="#1c2418" opacity="0.055" />
      <circle cx="3" cy="2.5" r="0.2" fill="#1e4d56" opacity="0.045" />
    </pattern>
    <style>
      .land { animation: breathe 6s ease-in-out infinite; }
      .pin { transform-box: fill-box; transform-origin: center; animation: drop 650ms cubic-bezier(0.22, 1, 0.36, 1) both; }
      @keyframes drop { from { opacity: 0; transform: translateY(-8px) scale(0.85); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes breathe { 0%, 100% { opacity: 1; } 50% { opacity: 0.92; } }
      @media (prefers-reduced-motion: reduce) { .land, .pin { animation: none; } }
    </style>
  </defs>
  <rect width="${VIEW_W}" height="${VIEW_H}" fill="url(#${code}-sea)" />
  <ellipse cx="30" cy="42" rx="42" ry="28" fill="#6aa7b4" opacity="0.26" />
  <ellipse cx="198" cy="240" rx="46" ry="32" fill="#2f6670" opacity="0.2" />
  ${neighbourPaths}
  <path class="land" fill="url(#${code}-land)" d="${landPath}" />
  <path fill="none" stroke="#fffaf1" stroke-width="1.6" opacity="0.4" d="${landPath}" />
  <rect width="${VIEW_W}" height="${VIEW_H}" fill="url(#${code}-grain)" />
  ${pinMarkup}
</svg>
`;
}

const outDir = join(root, "public/region-maps");
mkdirSync(outDir, { recursive: true });

const missing = [];
let written = 0;
for (const country of worldCountries) {
  const svg = svgFor(country.code.toLowerCase(), country.iso3);
  if (!svg) {
    missing.push(`${country.code}/${country.iso3}`);
    continue;
  }
  writeFileSync(join(outDir, `${country.code.toLowerCase()}.svg`), svg);
  written += 1;
}

console.log(`Wrote ${written} region maps`);
if (missing.length) {
  console.log(`Missing shapes: ${missing.join(", ")}`);
}
