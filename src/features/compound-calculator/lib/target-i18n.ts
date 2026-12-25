import type { Locale } from "@/lib/locales";

const en = {
  target: "Target amount",
  basis: "Target basis",
  failed: "Target results are temporarily unavailable. Please try again shortly.",
  invalid: "Review the highlighted fields and try again.",
  zero: "The initial investment alone reaches this scenario’s target; no recurring contributions are needed.",
  sampleHint: "This is an example. Change any value to see your own result.",
  scenarioRange: "Keep all three outlooks between −50% and 50%.",
  sentence: "To reach {target} in {years} {yearWord}, {break}starting with {principal} at {rate} a year",
  needs: "you would need to add",
  needsShort: "You would need to add",
  every: "every {frequency}.",
  per: { monthly: "per month", quarterly: "per quarter", annual: "per year" },
  assumptionsSentence: "With a {fee} yearly fee, {inflation} inflation, outlooks {spread} apart and the target in {basis}.",
  basisNominal: "{year} {units}",
  basisReal: "today’s {units}",
  currencyUnit: {
    EUR: { one: "euro", other: "euros" },
    USD: { one: "dollar", other: "dollars" },
    GBP: { one: "pound", other: "pounds" },
  },
  summaryNominal: "Your target is about {amount} in today’s money, and you put in {share} of every {unit}.",
  summaryReal: "Your target will be about {amount} in {year}, and you put in {share} of every {unit}.",
  goalLine: "Your target · {amount}",
  reached: "You reach your target",
  currencyNote: "Amounts are shown in {currency}, with no conversion.",
} as const;
type Copy<T> = { [Key in keyof T]: T[Key] extends string ? string : Copy<T[Key]> };
type TargetText = Copy<typeof en>;
const es: TargetText = {
  target: "Importe objetivo",
  basis: "Base del objetivo",
  failed: "Los resultados no están disponibles temporalmente. Inténtalo de nuevo en breve.",
  invalid: "Revisa los campos marcados e inténtalo de nuevo.",
  zero: "La inversión inicial alcanza por sí sola el objetivo de este escenario; no hacen falta aportaciones periódicas.",
  sampleHint: "Esto es un ejemplo. Cambia cualquier valor para ver tu resultado.",
  scenarioRange: "Mantén los tres escenarios entre −50 % y 50 %.",
  sentence: "Para llegar a {target} en {years} {yearWord}, {break}empezando con {principal} al {rate} anual",
  needs: "tendrías que aportar",
  needsShort: "Tendrías que aportar",
  every: "cada {frequency}.",
  per: { monthly: "al mes", quarterly: "al trimestre", annual: "al año" },
  assumptionsSentence: "Con un {fee} de comisión anual, un {inflation} de inflación, escenarios a {spread} y el objetivo en {basis}.",
  basisNominal: "{units} de {year}",
  basisReal: "{units} de hoy",
  currencyUnit: {
    EUR: { one: "euro", other: "euros" },
    USD: { one: "dólar", other: "dólares" },
    GBP: { one: "libra", other: "libras" },
  },
  summaryNominal: "Tu objetivo son unos {amount} en dinero de hoy, y tú pones {share} de cada {unit}.",
  summaryReal: "Tu objetivo serán unos {amount} en {year}, y tú pones {share} de cada {unit}.",
  goalLine: "Tu objetivo · {amount}",
  reached: "Llegas a tu objetivo",
  currencyNote: "Los importes se muestran en {currency}, sin conversión.",
};
export function getTargetText(locale: Locale): TargetText { return locale === "es" ? es : en; }
