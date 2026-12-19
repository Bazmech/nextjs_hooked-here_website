"use client";

import { useState } from "react";

type RegionMapCode = string;

/** Real fishery coordinates projected into this SVG's UK frame. */
const ukPins = [
  { id: "fieldsons", x: 143.1, y: 133.5, accent: false },
  { id: "wrightington", x: 121.2, y: 164, accent: false },
  { id: "southfield", x: 156, y: 162.4, accent: true },
  { id: "barston", x: 142.2, y: 200.5, accent: false },
  { id: "oakford", x: 189.2, y: 220.3, accent: false },
] as const;

function UkRegionMap() {
  return (
    <div className="region-map" aria-hidden="true">
      <svg
        className="region-map-canvas"
        viewBox="0 0 220 280"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="uk-region-sea" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8fc4ce" />
            <stop offset="45%" stopColor="#5a9ba8" />
            <stop offset="100%" stopColor="#1e4d56" />
          </linearGradient>
          <linearGradient id="uk-region-land" x1="20%" y1="5%" x2="80%" y2="95%">
            <stop offset="0%" stopColor="#dce8d0" />
            <stop offset="52%" stopColor="#b7c9a6" />
            <stop offset="100%" stopColor="#8fa87c" />
          </linearGradient>
          <pattern id="uk-region-grain" width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.28" fill="#1c2418" opacity="0.055" />
            <circle cx="3" cy="2.5" r="0.2" fill="#1e4d56" opacity="0.045" />
          </pattern>
        </defs>

        <rect width="220" height="280" fill="url(#uk-region-sea)" />
        <ellipse cx="30" cy="42" rx="42" ry="28" fill="#6aa7b4" opacity="0.26" />
        <ellipse cx="198" cy="240" rx="46" ry="32" fill="#2f6670" opacity="0.2" />

        {/* Ireland */}
        <path
          fill="#a7bf96"
          opacity="0.46"
          d="M 49.3 115.7 L 22.6 121.7 L 8.2 140 L 4.1 173.5 L 4.1 210 L 4.1 228.3 L 12.3 225.2 L 45.2 207 L 51.4 173.5 L 53.5 152.2 L 57.6 121.7 Z"
        />

        {/* Great Britain — projected from a coarse coastline ring */}
        <path
          className="region-map-land"
          fill="url(#uk-region-land)"
          d="M 114.1 10.7 L 96.6 13.7 L 72 24.3 L 59.6 56.3 L 49.3 65.4 L 63.7 79.1 L 76.1 91.3 L 61.7 112.6 L 73 126.3 L 104.9 124.8 L 102.8 137 L 109 146.1 L 113.1 167.4 L 82.2 173.5 L 80.2 185.7 L 92.5 200.9 L 67.9 217.6 L 90.5 226.7 L 111 231.3 L 104.9 237.4 L 90.5 242 L 75 257.2 L 59.6 272.4 L 74 270.9 L 103.8 263.3 L 126.4 255.7 L 154.2 251.1 L 180.9 249.6 L 205.6 242 L 193.3 231.3 L 202.5 220.7 L 209.7 210 L 209.7 187.2 L 180.9 170.4 L 170.7 159.8 L 170.7 147.6 L 162.4 135.4 L 148 121.7 L 141.9 103.5 L 131.6 92.8 L 123.4 85.2 L 131.6 65.4 L 139.8 45.7 L 135.7 39.6 L 133.6 21.3 Z"
        />

        <path
          fill="none"
          stroke="#fffaf1"
          strokeWidth="1.6"
          opacity="0.4"
          d="M 114.1 10.7 L 96.6 13.7 L 72 24.3 L 59.6 56.3 L 49.3 65.4 L 63.7 79.1 L 76.1 91.3 L 61.7 112.6 L 73 126.3 L 104.9 124.8 L 102.8 137 L 109 146.1 L 113.1 167.4 L 82.2 173.5 L 80.2 185.7 L 92.5 200.9 L 67.9 217.6 L 90.5 226.7 L 111 231.3 L 104.9 237.4 L 90.5 242 L 75 257.2 L 59.6 272.4 L 74 270.9 L 103.8 263.3 L 126.4 255.7 L 154.2 251.1 L 180.9 249.6 L 205.6 242 L 193.3 231.3 L 202.5 220.7 L 209.7 210 L 209.7 187.2 L 180.9 170.4 L 170.7 159.8 L 170.7 147.6 L 162.4 135.4 L 148 121.7 L 141.9 103.5 L 131.6 92.8 L 123.4 85.2 L 131.6 65.4 L 139.8 45.7 L 135.7 39.6 L 133.6 21.3 Z"
        />

        <path
          d="M 120 70 C 126 110, 130 150, 122 190 C 114 220, 100 245, 88 262"
          fill="none"
          stroke="#4f8f9c"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.24"
        />

        <rect width="220" height="280" fill="url(#uk-region-grain)" />

        {ukPins.map((pin, index) => (
          <g
            key={pin.id}
            className="region-map-pin-svg"
            style={{ animationDelay: `${140 + index * 70}ms` }}
          >
            {pin.accent ? (
              <circle cx={pin.x} cy={pin.y} r="9" fill="#a9782f" opacity="0.28" />
            ) : null}
            <circle
              cx={pin.x}
              cy={pin.y}
              r={pin.accent ? 5 : 4.2}
              fill={pin.accent ? "#a9782f" : "#2f5d3a"}
              stroke="#fffaf1"
              strokeWidth="1.8"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Real fishery coordinates projected into this SVG's France frame. */
const frPins = [
  { id: "annecy", x: 198.6, y: 131.6, accent: false },
  { id: "der", x: 178.1, y: 74.5, accent: false },
  { id: "brillac", x: 121, y: 127.2, accent: true },
  { id: "iktus", x: 103.5, y: 184.8, accent: false },
  { id: "sainte-croix", x: 198.8, y: 175.2, accent: false },
] as const;

/** Coarse coastline, projected so Brittany, the Channel, and the Med stay in frame. */
const frCoast =
  "M 146.3 22.0 L 140.0 24.3 L 132.5 26.6 L 132.9 29.5 L 132.2 36.8 L 130.2 42.7 L 125.2 46.3 L 115.2 49.8 L 111.2 55.2 L 104.0 56.5 L 96.8 57.3 L 91.8 56.5 L 86.4 52.5 L 81.7 50.6 L 83.8 54.2 L 85.3 59.4 L 87.2 68.2 L 81.7 73.0 L 78.8 72.8 L 67.3 69.9 L 59.4 68.6 L 49.3 71.4 L 41.1 76.2 L 39.2 78.7 L 42.8 84.5 L 44.2 87.7 L 48.6 91.2 L 56.5 92.5 L 64.4 96.0 L 73.0 98.1 L 78.4 101.9 L 78.1 106.5 L 81.0 114.9 L 85.3 119.0 L 91.0 124.3 L 90.8 129.5 L 92.2 134.7 L 98.5 137.9 L 96.1 141.4 L 93.1 144.8 L 91.9 156.5 L 91.3 166.1 L 88.9 177.6 L 84.1 183.3 L 88.9 189.5 L 99.0 193.7 L 110.5 197.1 L 122.7 200.0 L 132.1 201.7 L 145.0 202.9 L 155.4 203.1 L 153.7 199.2 L 153.7 192.3 L 158.0 186.6 L 162.7 183.3 L 169.5 184.3 L 176.7 184.5 L 183.2 186.0 L 187.1 185.4 L 190.4 187.4 L 195.1 189.5 L 201.2 188.3 L 205.4 185.6 L 209.1 182.4 L 212.3 179.1 L 218.0 174.9 L 217.5 167.2 L 209.1 156.7 L 205.5 146.2 L 208.4 136.8 L 209.1 130.1 L 204.1 124.3 L 197.9 122.2 L 197.6 117.0 L 204.1 109.6 L 211.3 102.3 L 215.6 97.1 L 219.0 95.2 L 218.0 88.7 L 219.5 81.4 L 221.8 75.1 L 226.4 68.8 L 227.5 66.1 L 209.8 61.5 L 199.0 58.4 L 193.3 55.2 L 183.9 50.6 L 178.9 44.8 L 173.8 40.2 L 165.2 36.8 L 155.1 33.3 L 149.4 28.1 L 146.5 23.5 Z";

const frCorsica =
  "M 244.8 191.2 L 246.3 197.5 L 247.3 204.8 L 245.4 213.2 L 243.4 221.5 L 241.5 225.3 L 238.6 223.0 L 235.3 215.3 L 233.6 206.9 L 236.2 199.2 L 241.1 193.3 Z";

const frNeighbours = [
  {
    id: "england",
    d: "M 27.7 43.3 L 44.2 40.2 L 58.6 37.5 L 68.7 34.7 L 81.0 32.7 L 94.6 30.6 L 109.0 29.3 L 116.2 27.6 L 124.9 24.9 L 128.8 21.4 L 127.3 4.0 L 47.8 4.0 L 39.9 20.7 L 32.0 35.4 Z",
  },
  {
    id: "low-countries",
    d: "M 146.3 22.0 L 149.8 20.1 L 155.8 17.0 L 163.0 14.5 L 169.5 11.7 L 175.3 7.6 L 182.5 4.0 L 214.9 4.0 L 218.5 30.1 L 227.8 51.1 L 227.5 66.1 L 209.8 61.5 L 199.0 58.4 L 193.3 55.2 L 183.9 50.6 L 178.9 44.8 L 173.8 40.2 L 165.2 36.8 L 155.1 33.3 L 149.4 28.1 L 146.5 23.5 Z",
  },
  {
    id: "spain",
    d: "M 84.1 183.3 L 76.6 182.4 L 65.1 181.2 L 52.2 182.4 L 36.3 182.8 L 20.5 184.5 L 14.7 188.1 L 14.7 232.0 L 156.6 232.0 L 155.4 203.1 L 145.0 202.9 L 132.1 201.7 L 122.7 200.0 L 110.5 197.1 L 99.0 193.7 L 88.9 189.5 Z",
  },
  {
    id: "alps",
    d: "M 227.5 66.1 L 226.4 68.8 L 221.8 75.1 L 219.5 81.4 L 218.0 88.7 L 219.0 95.2 L 215.6 97.1 L 211.3 102.3 L 204.1 109.6 L 197.6 117.0 L 197.9 122.2 L 204.1 124.3 L 209.1 130.1 L 208.4 136.8 L 205.5 146.2 L 209.1 156.7 L 217.5 167.2 L 218.0 174.9 L 225.7 171.3 L 235.8 167.8 L 243.7 166.1 L 251.6 171.3 L 259.5 176.2 L 265.3 180.8 L 265.3 120.1 L 265.3 66.1 Z",
  },
] as const;

function FrRegionMap() {
  return (
    <div className="region-map" aria-hidden="true">
      <svg
        className="region-map-canvas"
        viewBox="0 0 280 236"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="fr-region-sea" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8fc4ce" />
            <stop offset="45%" stopColor="#5a9ba8" />
            <stop offset="100%" stopColor="#1e4d56" />
          </linearGradient>
          <linearGradient id="fr-region-land" x1="20%" y1="5%" x2="80%" y2="95%">
            <stop offset="0%" stopColor="#dce8d0" />
            <stop offset="52%" stopColor="#b7c9a6" />
            <stop offset="100%" stopColor="#8fa87c" />
          </linearGradient>
          <pattern id="fr-region-grain" width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.28" fill="#1c2418" opacity="0.055" />
            <circle cx="3" cy="2.5" r="0.2" fill="#1e4d56" opacity="0.045" />
          </pattern>
        </defs>

        <rect width="280" height="236" fill="url(#fr-region-sea)" />
        <ellipse cx="48" cy="155" rx="52" ry="34" fill="#6aa7b4" opacity="0.24" />
        <ellipse cx="196" cy="210" rx="36" ry="18" fill="#2f6670" opacity="0.18" />

        {frNeighbours.map((land) => (
          <path key={land.id} fill="#a7bf96" opacity="0.46" d={land.d} />
        ))}

        <path className="region-map-land" fill="url(#fr-region-land)" d={frCoast} />
        <path className="region-map-land" fill="url(#fr-region-land)" d={frCorsica} />

        <path fill="none" stroke="#fffaf1" strokeWidth="1.8" opacity="0.4" d={frCoast} />
        <path fill="none" stroke="#fffaf1" strokeWidth="1.3" opacity="0.35" d={frCorsica} />

        <path
          d="M 168.1 151.5 L 155.8 137.9 L 137.1 122.2 L 111.9 103.4 L 79.5 101.9"
          fill="none"
          stroke="#4f8f9c"
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.22"
        />
        <path
          d="M 196.9 125.3 L 189.7 134.7 L 178.9 148.3 L 178.2 166.1 L 176.7 182.8"
          fill="none"
          stroke="#4f8f9c"
          strokeWidth="3.2"
          strokeLinecap="round"
          opacity="0.22"
        />

        <rect width="280" height="236" fill="url(#fr-region-grain)" />

        {frPins.map((pin, index) => (
          <g
            key={pin.id}
            className="region-map-pin-svg"
            style={{ animationDelay: `${140 + index * 70}ms` }}
          >
            {pin.accent ? (
              <circle cx={pin.x} cy={pin.y} r="11" fill="#a9782f" opacity="0.28" />
            ) : null}
            <circle
              cx={pin.x}
              cy={pin.y}
              r={pin.accent ? 6.4 : 5.3}
              fill={pin.accent ? "#a9782f" : "#2f5d3a"}
              stroke="#fffaf1"
              strokeWidth="2.2"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

function GeneratedRegionMap({ code }: { code: string }) {
  const [failed, setFailed] = useState(false);
  const slug = code.toLowerCase();

  if (failed || !/^[a-z]{2,3}$/.test(slug)) {
    return <GenericRegionMap code={code} />;
  }

  return (
    <div className="region-map" aria-hidden="true">
      <img
        className="region-map-canvas"
        src={`/region-maps/${slug}.svg`}
        alt=""
        onError={() => setFailed(true)}
      />
    </div>
  );
}

function GenericRegionMap({ code }: { code: string }) {
  const seaId = `generic-region-sea-${code}`;
  const landId = `generic-region-land-${code}`;
  return (
    <div className="region-map" aria-hidden="true">
      <svg
        className="region-map-canvas"
        viewBox="0 0 220 280"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={seaId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8fc4ce" />
            <stop offset="45%" stopColor="#5a9ba8" />
            <stop offset="100%" stopColor="#1e4d56" />
          </linearGradient>
          <linearGradient id={landId} x1="20%" y1="5%" x2="80%" y2="95%">
            <stop offset="0%" stopColor="#dce8d0" />
            <stop offset="52%" stopColor="#b7c9a6" />
            <stop offset="100%" stopColor="#8fa87c" />
          </linearGradient>
        </defs>
        <rect width="220" height="280" fill={`url(#${seaId})`} />
        <ellipse cx="110" cy="148" rx="78" ry="92" fill={`url(#${landId})`} />
        <ellipse cx="78" cy="118" rx="28" ry="22" fill="#a7bf96" opacity="0.55" />
        <circle cx="96" cy="132" r="5.3" fill="#2f5d3a" stroke="#fffaf1" strokeWidth="2.2" />
        <circle cx="128" cy="156" r="6.4" fill="#a9782f" stroke="#fffaf1" strokeWidth="2.2" />
        <circle cx="104" cy="178" r="5.3" fill="#2f5d3a" stroke="#fffaf1" strokeWidth="2.2" />
      </svg>
    </div>
  );
}

export function RegionMap({ code }: { code: RegionMapCode }) {
  if (code === "UK") return <UkRegionMap />;
  if (code === "FR") return <FrRegionMap />;
  return <GeneratedRegionMap key={code} code={code} />;
}
