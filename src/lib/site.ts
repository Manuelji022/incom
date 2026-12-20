import type { Locale } from "@/lib/locales";

// Public origin for canonical URLs, hreflang alternates, the sitemap and Open Graph.
// Set SITE_URL per deployment (see .env.example).
export const siteUrl = new URL(process.env.SITE_URL ?? "http://localhost:3000");

export type SiteRoute = "" | "/portfolio";

/** Canonical and hreflang alternates for one route: each locale points at itself, en/es are listed, x-default is English. */
export function routeAlternates(lang: Locale, route: SiteRoute) {
  return {
    canonical: `/${lang}${route}`,
    languages: {
      en: `/en${route}`,
      es: `/es${route}`,
      "x-default": `/en${route}`,
    },
  };
}
