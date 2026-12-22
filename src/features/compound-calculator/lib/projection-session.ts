import { parseProjectionResponse } from "@/features/compound-calculator/api/compound-interest";
import { hasLocale, type Locale } from "@/lib/locales";
import { isCurrency, type Currency } from "@/lib/currency";
import type { CompoundInterestProjectionResponse, ProjectionScenario } from "@/features/compound-calculator/types/compound-interest";

const storageKey = "incom:projection-session:v1";

export type ProjectionSession = {
  destination: Locale;
  values: Record<string, string>;
  /** The values behind `projection`, when `values` holds edits that are not calculated yet. */
  calculatedValues?: Record<string, string>;
  projection: CompoundInterestProjectionResponse;
  sample: boolean;
  selectedName: ProjectionScenario["name"];
  currency: Currency;
  stale: boolean;
  sidebarCollapsed: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseValues(value: unknown): Record<string, string> | null {
  if (!isRecord(value)) return null;
  const values: Record<string, string> = {};
  for (const [name, fieldValue] of Object.entries(value)) {
    if (typeof fieldValue !== "string") return null;
    values[name] = fieldValue;
  }
  return values;
}

export function parseProjectionSession(value: unknown): ProjectionSession | null {
  if (!isRecord(value) || typeof value.destination !== "string" || !hasLocale(value.destination) ||
      typeof value.sample !== "boolean" ||
      (value.selectedName !== "low" && value.selectedName !== "expected" && value.selectedName !== "high") ||
      typeof value.currency !== "string" || !isCurrency(value.currency) ||
      typeof value.stale !== "boolean" || typeof value.sidebarCollapsed !== "boolean") return null;
  const values = parseValues(value.values);
  // Sessions saved before this field existed have no pending edits: their values are the calculated ones.
  const calculatedValues = value.calculatedValues === undefined ? undefined : parseValues(value.calculatedValues);
  if (values === null || calculatedValues === null) return null;
  try {
    return {
      destination: value.destination,
      values,
      ...(calculatedValues ? { calculatedValues } : {}),
      projection: parseProjectionResponse(value.projection),
      sample: value.sample,
      selectedName: value.selectedName,
      currency: value.currency,
      stale: value.stale,
      sidebarCollapsed: value.sidebarCollapsed,
    };
  } catch {
    return null;
  }
}

export function saveProjectionSession(session: ProjectionSession): boolean {
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

// Read without clearing: the calculator restores it on mount and the navigation menu previews the same run.
export function peekProjectionSession(locale: Locale): ProjectionSession | null {
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (raw === null) return null;
    const session = parseProjectionSession(JSON.parse(raw));
    return session && session.destination === locale ? session : null;
  } catch {
    return null;
  }
}
