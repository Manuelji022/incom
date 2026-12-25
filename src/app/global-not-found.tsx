import type { Metadata, Viewport } from "next";
import { themeColors } from "@/lib/theme-colors";
import { headers } from "next/headers";
import "./globals.css";
import { fontVariables } from "@/lib/fonts";
import { NotFoundScreen } from "@/components/not-found-screen";

export const metadata: Metadata = {
  title: "404 | Olive Capital",
  description: "The page you’re looking for could not be found.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: themeColors.light },
    { media: "(prefers-color-scheme: dark)", color: themeColors.dark },
  ],
};

export default async function GlobalNotFound() {
  const locale = (await headers()).get("x-incom-locale") === "es" ? "es" : "en";
  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var theme=localStorage.getItem("incom-theme");if(theme==="light"||theme==="dark"){document.documentElement.classList.add(theme)}}catch{}` }} />
      </head>
      <body>
        <NotFoundScreen includeSkipLink initialLocale={locale} />
      </body>
    </html>
  );
}
