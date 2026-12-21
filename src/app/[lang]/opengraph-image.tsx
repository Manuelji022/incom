import { ImageResponse } from "next/og";
import { getDictionary } from "@/lib/i18n";
import { hasLocale } from "@/lib/locales";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Per-locale card built from the localized site metadata, so /es shares Spanish copy.
export default async function OpenGraphImage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const text = getDictionary(hasLocale(lang) ? lang : "en").metadata;
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 80, background: "#FAFAFA", color: "#171717" }}>
        <div style={{ display: "flex", fontSize: 32, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>{text.title}</div>
        <div style={{ display: "flex", fontSize: 88, fontWeight: 700, letterSpacing: -3, lineHeight: 1 }}>{text.description}</div>
      </div>
    ),
    { ...size },
  );
}
