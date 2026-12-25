export const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;

/** Normalize a decimal comma without converting through a floating point number. */
export function normalizeDecimalInput(value: string): string {
  const trimmed = value.trim();
  if (!DECIMAL_PATTERN.test(trimmed)) return trimmed;
  const decimal = trimmed.replace(",", ".").replace(/^\+/, "");
  const negative = decimal.startsWith("-");
  const [whole = "", fraction] = (negative ? decimal.slice(1) : decimal).split(".");
  const integer = whole.replace(/^0+(?=\d)/, "") || "0";
  if (integer === "0" && (!fraction || /^0+$/.test(fraction))) return "0";
  return `${negative ? "-" : ""}${integer}${fraction ? `.${fraction}` : ""}`;
}

export function isValidDecimalInput(value: string): boolean {
  return value.trim() === "" || DECIMAL_PATTERN.test(value.trim());
}
