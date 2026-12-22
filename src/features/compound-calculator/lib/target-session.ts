import { parseTargetResponse } from "@/features/compound-calculator/lib/compound-interest-target";
import { targetDefaults, type TargetFormValues } from "@/features/compound-calculator/lib/target-form";
import type { TargetResponse } from "@/features/compound-calculator/types/compound-interest-target";
import { isCurrency } from "@/lib/currency";

export const targetSessionKey = "incom:target-session:v3";

/** `result` is null while the page still shows the sample; `stale` means the values were edited after it. */
export type TargetSession = { values: TargetFormValues; result: TargetResponse | null; stale: boolean };

export function saveTargetSession(session: TargetSession): boolean {
  try {
    window.sessionStorage.setItem(targetSessionKey, JSON.stringify(session));
    return true;
  } catch {
    return false;
  }
}

export function readTargetSession(): TargetSession | null {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(targetSessionKey) ?? "null");
    if (!saved || typeof saved.values !== "object" || !saved.values || !Object.values(saved.values).every((value) => typeof value === "string")) return null;
    const values: TargetFormValues = { ...targetDefaults, ...saved.values };
    if (!isCurrency(values.currency)) values.currency = targetDefaults.currency;
    return { values, result: saved.result ? parseTargetResponse(saved.result) : null, stale: saved.stale === true };
  } catch {
    return null;
  }
}
