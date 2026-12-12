const pins = [
  { id: "north-bank", x: 28, y: 34, label: "North bank" },
  { id: "reed-margin", x: 48, y: 52, label: "Reed margin", open: true },
  { id: "far-peg", x: 66, y: 42, label: "Far peg" },
  { id: "boat-swim", x: 74, y: 62, label: "Boat swim" },
  { id: "slipway", x: 40, y: 68, label: "Slipway" },
] as const;

export function HeroMap() {
  return (
    <div
      className="hero-map"
      role="img"
      aria-label="Illustrated map of swims around a stillwater, with the reed margin pin open"
    >
      <svg
        className="hero-map-canvas"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="heroLand" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d9e5cf" />
            <stop offset="55%" stopColor="#c5d6b8" />
            <stop offset="100%" stopColor="#b4c7a6" />
          </linearGradient>
          <linearGradient id="heroWater" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7eb8c4" />
            <stop offset="50%" stopColor="#4f8f9c" />
            <stop offset="100%" stopColor="#1e4d56" />
          </linearGradient>
          <pattern id="heroGrain" width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.3" fill="#1c2418" opacity="0.06" />
            <circle cx="3" cy="2.4" r="0.22" fill="#1e4d56" opacity="0.05" />
          </pattern>
        </defs>

        <rect width="100" height="100" fill="url(#heroLand)" />
        <ellipse cx="16" cy="18" rx="14" ry="10" fill="#aec49f" opacity="0.55" />
        <ellipse cx="86" cy="78" rx="16" ry="12" fill="#a7bf96" opacity="0.5" />
        <ellipse cx="84" cy="16" rx="11" ry="8" fill="#b4c8a8" opacity="0.45" />

        <path
          className="hero-map-water"
          d="M -4 56
             C 14 48, 22 40, 32 38
             C 46 35, 52 46, 58 52
             C 66 60, 74 54, 84 46
             C 92 40, 98 36, 104 34
             L 104 74
             C 94 72, 88 68, 80 70
             C 68 74, 60 80, 48 78
             C 34 75, 20 80, 6 86
             C 0 88, -2 82, -4 78 Z"
          fill="url(#heroWater)"
        />
        <path
          d="M -4 56 C 14 48, 22 40, 32 38 C 46 35, 52 46, 58 52 C 66 60, 74 54, 84 46 C 92 40, 98 36, 104 34"
          fill="none"
          stroke="#d7eef2"
          strokeWidth="0.35"
          opacity="0.65"
        />
        <path
          d="M 54 52 C 50 40, 46 26, 42 10"
          fill="none"
          stroke="#4f8f9c"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.85"
        />

        <path
          d="M 10 16 C 24 24, 36 30, 46 48 C 54 60, 68 72, 94 86"
          fill="none"
          stroke="#fffaf1"
          strokeWidth="1.05"
          strokeLinecap="round"
          opacity="0.9"
        />
        <path
          d="M 10 16 C 24 24, 36 30, 46 48 C 54 60, 68 72, 94 86"
          fill="none"
          stroke="#d8d0c0"
          strokeWidth="0.25"
          strokeDasharray="1.1 0.7"
          opacity="0.75"
        />
        <path
          d="M 42 42 L 60 58"
          fill="none"
          stroke="#fffaf1"
          strokeWidth="1.25"
          strokeLinecap="round"
        />

        <g fill="#9eb092" opacity="0.35">
          <rect x="12" y="28" width="4" height="2.8" rx="0.4" />
          <rect x="18" y="30" width="3.4" height="2.4" rx="0.4" />
          <rect x="70" y="20" width="4" height="2.8" rx="0.4" />
          <rect x="76" y="24" width="3.6" height="2.4" rx="0.4" />
          <rect x="22" y="74" width="4.5" height="2.8" rx="0.4" />
        </g>

        <ellipse cx="60" cy="64" rx="4.2" ry="2.6" fill="#b7c9ad" />
        <rect width="100" height="100" fill="url(#heroGrain)" />
      </svg>

      {pins.map((pin, index) => (
        <div
          key={pin.id}
          className="hero-map-pin"
          style={{
            left: `${pin.x}%`,
            top: `${pin.y}%`,
            animationDelay: `${160 + index * 80}ms`,
          }}
        >
          {"open" in pin && pin.open ? (
            <div className="hero-map-popup">
              <p className="hero-map-popup-kicker">Open now</p>
              <p className="hero-map-popup-title">{pin.label}</p>
              <p className="hero-map-popup-meta">Photograph pinned · stillwater</p>
              <span className="hero-map-popup-caret" aria-hidden="true" />
            </div>
          ) : null}
          <span
            className={`hero-map-marker${"open" in pin && pin.open ? " is-open" : ""}`}
            aria-hidden="true"
          />
        </div>
      ))}
    </div>
  );
}
