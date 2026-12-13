import type { FishingRegion } from "@/lib/fishing-regions";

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

const frPins = [
  { id: "annecy", x: 168, y: 148, accent: false },
  { id: "der", x: 148, y: 78, accent: false },
  { id: "brillac", x: 98, y: 138, accent: true },
  { id: "iktus", x: 78, y: 188, accent: false },
  { id: "sainte-croix", x: 158, y: 188, accent: false },
] as const;

function FrRegionMap() {
  return (
    <div className="region-map" aria-hidden="true">
      <svg
        className="region-map-canvas"
        viewBox="0 0 220 280"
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

        <rect width="220" height="280" fill="url(#fr-region-sea)" />
        <ellipse cx="28" cy="48" rx="40" ry="26" fill="#6aa7b4" opacity="0.24" />
        <ellipse cx="196" cy="228" rx="44" ry="30" fill="#2f6670" opacity="0.18" />

        {/* Coarse France outline for the region card */}
        <path
          className="region-map-land"
          fill="url(#fr-region-land)"
          d="M 118 36
             C 132 34, 148 42, 158 54
             C 172 72, 178 92, 176 112
             C 174 132, 182 148, 188 168
             C 194 188, 186 204, 172 216
             C 158 228, 148 242, 136 252
             C 122 264, 104 262, 90 250
             C 76 238, 64 226, 52 210
             C 40 194, 36 176, 40 156
             C 44 136, 40 118, 46 98
             C 52 78, 66 60, 84 48
             C 96 40, 106 38, 118 36 Z"
        />

        <path
          fill="none"
          stroke="#fffaf1"
          strokeWidth="1.6"
          opacity="0.4"
          d="M 118 36
             C 132 34, 148 42, 158 54
             C 172 72, 178 92, 176 112
             C 174 132, 182 148, 188 168
             C 194 188, 186 204, 172 216
             C 158 228, 148 242, 136 252
             C 122 264, 104 262, 90 250
             C 76 238, 64 226, 52 210
             C 40 194, 36 176, 40 156
             C 44 136, 40 118, 46 98
             C 52 78, 66 60, 84 48
             C 96 40, 106 38, 118 36 Z"
        />

        <path
          d="M 92 88 C 108 110, 118 140, 124 170 C 130 198, 128 224, 118 246"
          fill="none"
          stroke="#4f8f9c"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity="0.22"
        />

        <rect width="220" height="280" fill="url(#fr-region-grain)" />

        {frPins.map((pin, index) => (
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

export function RegionMap({ code }: { code: FishingRegion["code"] }) {
  if (code === "UK") return <UkRegionMap />;
  if (code === "FR") return <FrRegionMap />;
  return null;
}
