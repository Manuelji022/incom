import type { MetadataRoute } from "next";
import { locales } from "@/lib/locales";
import { routeAlternates, siteUrl, type SiteRoute } from "@/lib/site";

const routes: SiteRoute[] = ["", "/portfolio"];

function absolute(path: string) {
  return new URL(path, siteUrl).toString();
}

export default function sitemap(): MetadataRoute.Sitemap {
  return locales.flatMap((lang) =>
    routes.map((route) => {
      const { canonical, languages } = routeAlternates(lang, route);
      return {
        url: absolute(canonical),
        alternates: {
          languages: Object.fromEntries(
            Object.entries(languages).map(([code, path]) => [code, absolute(path)]),
          ),
        },
      };
    }),
  );
}
