import { ImageResponse } from "next/og";

// Same olive mark as the header logo (brand-logo.tsx), rasterised for iOS home screens.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Satori renders outside the page CSS, so the mark needs its literal ink colour.
const INK = "#171717";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#FAFAFA" }}>
        <svg width="104" height="112" viewBox="0 0 82 88">
          <path fill={INK} d="m55.5 18.88c-11.43 6.58-23.93 15.2-29.69 28.13-3.67 8.28-3.99 19.35-4.43 26.81 0.71-0.53 1.46-1.16 2.2-1.96 11.56-6.25 20.57-13.61 26.99-26.17 5.18-10 6.76-19.62 8.18-29.85-1.11 0.97-2.24 1.93-3.25 3.04zm-33.38 53.19c8.31-19.62 21.67-35.86 32.13-50.44-9.55 18.78-21.67 33.78-32.13 50.44z" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
