"use client";

import { usePathname } from "next/navigation";
import { Footer } from "@/components/footer";
import { NotFoundScreen } from "@/components/not-found-screen";
import { footerLabel } from "@/lib/footer-label";

export default function LocaleNotFound() {
  const locale = usePathname()?.split("/")[1] === "es" ? "es" : "en";

  return <NotFoundScreen footer={<Footer label={footerLabel[locale]} />} />;
}
