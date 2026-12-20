import localFont from "next/font/local";

const geist = localFont({
  src: "../app/fonts/Geist-VariableFont.woff2",
  variable: "--font-geist",
  weight: "100 900",
  display: "swap",
});

export const fontVariables = geist.variable;
