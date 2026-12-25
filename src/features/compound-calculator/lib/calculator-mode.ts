export type CalculatorMode = "projection" | "target";

// Remembers the last calculator view for the tab; read by the navigation menu too.
export const calculatorModeSessionKey = "incom:calculator-mode:v1";

/** The view named in the URL wins; without one, the calculator reopens the view saved for this tab. */
export function resolveCalculatorMode(requested: string | null): CalculatorMode {
  if (requested === "projection" || requested === "target") return requested;
  try {
    return sessionStorage.getItem(calculatorModeSessionKey) === "target" ? "target" : "projection";
  } catch {
    return "projection";
  }
}
