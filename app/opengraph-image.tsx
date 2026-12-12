import { ImageResponse } from "next/og";

export const alt = "Hooked Here, a catch log";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#1e4d56",
          color: "#f3efe4",
          padding: "72px",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 6, color: "#e0b15a" }}>CATCH LOG</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 92, lineHeight: 0.95 }}>
          <span>Hooked Here</span>
          <span style={{ color: "#e0b15a", fontStyle: "italic" }}>Where it took the bait.</span>
        </div>
      </div>
    ),
    size,
  );
}
