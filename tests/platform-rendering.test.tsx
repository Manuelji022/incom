import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import type { ResolvingMetadata } from "next";
import { proxy } from "@/proxy";
import { generateMetadata as homeMetadata, revalidate } from "@/app/[lang]/page";
import { generateMetadata as portfolioMetadata } from "@/app/[lang]/portfolio/page";
import GlobalNotFound from "@/app/global-not-found";

vi.mock("@/lib/fonts", () => ({ fontVariables: "test-font" }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-incom-locale": "es" }) }));
vi.mock("@/components/not-found-screen", () => ({
  NotFoundScreen: ({ initialLocale }: { initialLocale: string }) => <h1>{initialLocale}</h1>,
}));

const parent = Promise.resolve({ openGraph: {
  type: "website", siteName: "Olive Capital", locale: "es_ES",
  images: [{ url: new URL("https://example.com/image"), width: 1200, height: 630, alt: "Olive Capital" }],
} }) as ResolvingMetadata;

describe("platform rendering", () => {
  it("retains inherited Open Graph fields on both localized pages", async () => {
    for (const generate of [homeMetadata, portfolioMetadata]) {
      const metadata = await generate({ params: Promise.resolve({ lang: "es" }), searchParams: Promise.resolve({}) } as never, parent);
      expect(metadata.openGraph).toMatchObject({ type: "website", siteName: "Olive Capital", locale: "es_ES", images: [{ width: 1200, height: 630, alt: "Olive Capital" }] });
    }
  });

  it("uses a positive ISR interval rather than rendering the home page per request", () => {
    expect(revalidate).toBe(3600);
  });

  it("passes the path locale to the 404 and initializes the saved theme before the body", async () => {
    const response = proxy(new NextRequest("https://example.com/es/missing"));
    expect(response.headers.get("x-middleware-request-x-incom-locale")).toBe("es");
    const html = renderToStaticMarkup(await GlobalNotFound());
    expect(html).toContain('lang="es"');
    expect(html).toContain("<h1>es</h1>");
    expect(html.indexOf('localStorage.getItem')).toBeLessThan(html.indexOf("<body>"));
  });
});
