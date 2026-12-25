import type { Locale } from "@/lib/locales";

// Navigation menu copy. Kept out of i18n.ts, which is server-only, because the header is a client component.
const navigationText = {
  en: {
    menu: "Menu",
    open: "Open menu",
    close: "Close menu",
    calculators: "Calculators",
    portfolio: "Portfolio",
    projection: "Projection",
    projectionDetail: "Plan your investment target",
    projectionPreview: "In {years} years you could have",
    projectionPreviewOne: "In {years} year you could have",
    projectionEmpty: "Run a projection to preview it here",
    compound: "Compound interest",
    compoundDetail: "See how your investment could grow",
    balancing: "Portfolio balancing",
    balancingDetail: "Review and rebalance your allocation",
    balancingPreview: "{moves} transfers to get back on target",
    balancingPreviewOne: "{moves} transfer to get back on target",
    balancedPreview: "Already on target",
    balancingSample: "Example",
    balancingMoves: "{moves} transfers",
    balancingMovesOne: "{moves} transfer",
    balancingEmpty: "Add values and targets to review your allocation",
    current: "You are here",
  },
  es: {
    menu: "Menú",
    open: "Abrir menú",
    close: "Cerrar menú",
    calculators: "Calculadoras",
    portfolio: "Cartera",
    projection: "Proyección",
    projectionDetail: "Planifica tu objetivo de inversión",
    projectionPreview: "En {years} años tendrías",
    projectionPreviewOne: "En {years} año tendrías",
    projectionEmpty: "Calcula una proyección para verla aquí",
    compound: "Interés compuesto",
    compoundDetail: "Descubre cómo crece tu inversión",
    balancing: "Equilibrio de cartera",
    balancingDetail: "Revisa y ajusta tu distribución",
    balancingPreview: "{moves} traspasos y vuelves a tu reparto",
    balancingPreviewOne: "{moves} traspaso y vuelves a tu reparto",
    balancedPreview: "Ya estás en tu reparto",
    balancingSample: "Ejemplo",
    balancingMoves: "{moves} traspasos",
    balancingMovesOne: "{moves} traspaso",
    balancingEmpty: "Añade valores y objetivos para revisar tu distribución",
    current: "Estás aquí",
  },
} as const;

export function getNavigationText(locale: Locale) {
  return navigationText[locale];
  }
