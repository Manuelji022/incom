import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { fontVariables } from "@/lib/fonts";
import { getDictionary } from "@/lib/i18n";
import { hasLocale, locales } from "@/lib/locales";
import { siteUrl } from "@/lib/site";
import { themeColors } from "@/lib/theme-colors";
import "../globals.css";

// Browser chrome follows the OS scheme here; ThemeToggle rewrites these tags when the user picks a theme.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: themeColors.light },
    { media: "(prefers-color-scheme: dark)", color: themeColors.dark },
  ],
};

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const text = getDictionary(lang);
  return {
    metadataBase: siteUrl,
    title: text.metadata.title,
    description: text.metadata.description,
    applicationName: text.metadata.title,
    openGraph: {
      type: "website",
      siteName: text.metadata.title,
      title: text.metadata.title,
      description: text.metadata.description,
      locale: lang === "es" ? "es_ES" : "en_IE",
      images: [{ url: `/${lang}/opengraph-image`, width: 1200, height: 630, alt: text.metadata.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: text.metadata.title,
      description: text.metadata.description,
      images: [`/${lang}/opengraph-image`],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <html lang={lang} className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Runs before first paint so a stored theme never flashes against the OS theme. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var theme=localStorage.getItem("incom-theme");if(theme==="light"||theme==="dark"){document.documentElement.classList.add(theme)}}catch{}`,
          }}
        />
      </head>
      <body>
        <a className="sr-only fixed start-4 top-4 z-(--z-skip-link) rounded-md bg-container px-4 py-3 text-base text-primary-foreground focus:not-sr-only focus:outline-2 focus:outline-offset-2 focus:outline-brand-border-focus" href="#main-content">
          {lang === "es" ? "Saltar al contenido principal" : "Skip to main content"}
        </a>
        {children}
      </body>
    </html>
  );
}
