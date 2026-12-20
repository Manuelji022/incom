import { ImageResponse } from "next/og";

export const alt = "Olive Capital";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 80, background: "#FAFAFA", color: "#171717" }}>
        <div style={{ display: "flex", fontSize: 32, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>Olive Capital</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 88, fontWeight: 700, letterSpacing: -3, lineHeight: 1 }}>Investment projections made clear.</div>
          <div style={{ display: "flex", fontSize: 32, color: "#4D4D4D" }}>Compound interest, scenarios and portfolio balancing.</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
