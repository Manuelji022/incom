import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { PortfolioTracker } from "@/features/portfolio-rebalancing/components/portfolio-tracker";
import { getDictionary } from "@/lib/i18n";
import { hasLocale } from "@/lib/locales";
import { routeAlternates } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/portfolio">, parent: ResolvingMetadata): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const text = getDictionary(lang);
  return {
    title: text.metadata.portfolioTitle,
    description: text.metadata.portfolioDescription,
    alternates: routeAlternates(lang, "/portfolio"),
    openGraph: { ...(await parent).openGraph, url: `/${lang}/portfolio`, title: text.metadata.portfolioTitle, description: text.metadata.portfolioDescription },
    twitter: { card: "summary_large_image", title: text.metadata.portfolioTitle, description: text.metadata.portfolioDescription, images: [`/${lang}/opengraph-image`] },
  };
}

export default async function PortfolioPage({ params }: PageProps<"/[lang]/portfolio">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const text = getDictionary(lang);
  return <PortfolioTracker locale={lang} copy={text.portfolio} languageLabel={text.language} themeLabel={text.theme} footerLabel={text.footer} />;
}
