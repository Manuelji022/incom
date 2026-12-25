import type { Metadata, ResolvingMetadata } from "next";
import { Footer } from "@/components/footer";
import { PageShell } from "@/components/page-shell";
import { ProjectionScenarioView } from "@/features/compound-calculator";
import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/i18n";
import { hasLocale } from "@/lib/locales";
import { getTargetText } from "@/features/compound-calculator/lib/target-i18n";
import { routeAlternates } from "@/lib/site";

// ISR keeps the page cached while refreshing the server year after rollover.
export const revalidate = 3600;

// The calculator also serves ?mode=target from this route, so both modes share its title and description.
export async function generateMetadata({ params }: PageProps<"/[lang]">, parent: ResolvingMetadata): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const text = getDictionary(lang);
  return {
    alternates: routeAlternates(lang, ""),
    openGraph: { ...(await parent).openGraph, url: `/${lang}`, title: text.metadata.title, description: text.metadata.description },
  };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const text = getDictionary(lang);
  return (
    <PageShell>
      <ProjectionScenarioView
        locale={lang}
        startYear={new Date().getFullYear()}
        targetText={getTargetText(lang)}
        dictionary={text}
      />
      <Footer label={text.footer} />
    </PageShell>
  );
}
