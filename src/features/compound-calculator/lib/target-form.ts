import { validateTargetInput } from "@/features/compound-calculator/lib/compound-interest-target";
import { isValidDecimalInput, normalizeDecimalInput } from "@/lib/decimal-input";
import type { TargetInput } from "@/features/compound-calculator/types/compound-interest-target";

export type TargetFieldName =
  | "currency"
  | "target_amount"
  | "target_basis"
  | "initial_principal"
  | "duration_years"
  | "expected_annual_return_percent"
  | "contribution_plan.frequency"
  | "contribution_plan.timing"
  | "contribution_plan.annual_increase_percent"
  | "annual_fee_percent"
  | "expected_annual_inflation_percent"
  | "scenario_range_percentage_points";

/** Raw text per field, as the sentence shows and edits it. Keys match the API's error fields and the session storage format. */
export type TargetFormValues = Record<TargetFieldName, string>;
export type TargetFieldErrors = Partial<Record<TargetFieldName, string>>;

export const targetDefaults: TargetFormValues = {
  currency: "EUR",
  target_amount: "1000000",
  target_basis: "nominal",
  initial_principal: "10000",
  duration_years: "20",
  expected_annual_return_percent: "7",
  "contribution_plan.frequency": "monthly",
  "contribution_plan.timing": "end",
  "contribution_plan.annual_increase_percent": "0",
  annual_fee_percent: "0.08",
  expected_annual_inflation_percent: "2.5",
  scenario_range_percentage_points: "2",
};

/** Stepper limits. They mirror validateTargetInput, which has the last word before a request. */
export const targetBounds = {
  target_amount: { min: 1, max: 1_000_000_000_000, step: 1000 },
  initial_principal: { min: 0, max: 1_000_000_000_000, step: 1000 },
  duration_years: { min: 1, max: 100, step: 1 },
  expected_annual_return_percent: { min: -50, max: 50, step: 0.1 },
  annual_fee_percent: { min: 0, max: 100, step: 0.01 },
  expected_annual_inflation_percent: { min: -10, max: 100, step: 0.1 },
  scenario_range_percentage_points: { min: 0, max: 50, step: 0.5 },
  "contribution_plan.annual_increase_percent": { min: -10, max: 100, step: 0.1 },
} as const;

const requiredFields = ["annual_fee_percent", "expected_annual_inflation_percent", "scenario_range_percentage_points"] as const;

/** Turn the sentence's text values into the API request. Defaults the API already applies are omitted. */
export function targetInputFromValues(values: TargetFormValues): TargetInput {
  const read = (name: TargetFieldName) => normalizeDecimalInput(values[name] ?? "");
  const input: TargetInput = {
    target_amount: read("target_amount"),
    initial_principal: read("initial_principal"),
    duration_years: Number(read("duration_years")),
    expected_annual_return_percent: read("expected_annual_return_percent"),
    contribution_plan: { frequency: read("contribution_plan.frequency") as TargetInput["contribution_plan"]["frequency"] },
  };
  if (read("target_basis") === "real") input.target_basis = "real";
  if (read("contribution_plan.timing") === "beginning") input.contribution_plan.timing = "beginning";
  const increase = read("contribution_plan.annual_increase_percent");
  if (increase !== "") input.contribution_plan.annual_increase_percent = increase;
  for (const key of requiredFields) {
    const value = read(key);
    if (value !== "") input[key] = value;
  }
  return input;
}

/** One localized message per invalid field; an empty object means valid. */
export function validateTargetValues(values: TargetFormValues, messages: { decimalInput: string; scenarioRange: string }): TargetFieldErrors {
  const errors: TargetFieldErrors = {};
  for (const { field } of validateTargetInput(targetInputFromValues(values))) {
    errors[field as TargetFieldName] = field === "scenario_range_percentage_points" ? messages.scenarioRange : messages.decimalInput;
  }
  // A single three-digit suffix after 1–3 nonzero-leading digits could be grouped thousands.
  // Reject that ambiguous spelling; other API-supported fractional amounts remain valid.
  for (const name of ["target_amount", "initial_principal"] as const) {
    const raw = values[name].trim();
    const normalized = normalizeDecimalInput(raw);
    if (!isValidDecimalInput(raw) || /^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(raw) || Number(normalized) > targetBounds[name].max) errors[name] = messages.decimalInput;
  }
  // The API would fill these in, but the sentence would then show a gap where its assumption should be.
  for (const name of requiredFields) if (values[name].trim() === "") errors[name] = messages.decimalInput;
  return errors;
}
