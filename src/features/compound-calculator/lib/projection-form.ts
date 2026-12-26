import type { CompoundInterestProjectionInput } from "@/features/compound-calculator/types/compound-interest";
import { isValidDecimalInput, normalizeDecimalInput } from "@/lib/decimal-input";

export type ProjectionFieldName =
  | "currency"
  | "initial_principal"
  | "recurring_contribution.amount"
  | "recurring_contribution.frequency"
  | "recurring_contribution.timing"
  | "recurring_contribution.annual_increase_percent"
  | "duration_years"
  | "expected_annual_return_percent"
  | "annual_fee_percent"
  | "expected_annual_inflation_percent"
  | "scenario_range_percentage_points";

/** Raw text per field, as the sentence shows and edits it. Keys match the session storage format. */
export type ProjectionValues = Record<ProjectionFieldName, string>;

export type ProjectionFieldErrors = Partial<Record<ProjectionFieldName, string>>;

export type ProjectionFormMessages = {
  decimalInput: string;
  missingPrincipal: string;
};

export const projectionDefaults: ProjectionValues = {
  currency: "EUR",
  initial_principal: "40000",
  "recurring_contribution.amount": "1000",
  "recurring_contribution.frequency": "monthly",
  "recurring_contribution.timing": "beginning",
  "recurring_contribution.annual_increase_percent": "2",
  duration_years: "25",
  expected_annual_return_percent: "8",
  annual_fee_percent: "0.05",
  expected_annual_inflation_percent: "2",
  scenario_range_percentage_points: "2",
};

type Bounds = { min: number; max: number; step: number };

/** Limits shared by the sentence steppers and validation. The API validates again on submit. */
export const projectionBounds: Record<Exclude<ProjectionFieldName, "currency" | "recurring_contribution.frequency" | "recurring_contribution.timing">, Bounds> = {
  initial_principal: { min: 0, max: 100_000_000, step: 1000 },
  "recurring_contribution.amount": { min: 0, max: 1_000_000, step: 100 },
  "recurring_contribution.annual_increase_percent": { min: 0, max: 20, step: 0.1 },
  duration_years: { min: 1, max: 100, step: 1 },
  expected_annual_return_percent: { min: -50, max: 50, step: 0.1 },
  annual_fee_percent: { min: 0, max: 10, step: 0.01 },
  expected_annual_inflation_percent: { min: -10, max: 20, step: 0.1 },
  scenario_range_percentage_points: { min: 0, max: 20, step: 0.5 },
};

const decimalFields = Object.keys(projectionBounds) as (keyof typeof projectionBounds)[];

function isSameValue(a: string, b: string) {
  const [left, right] = [normalizeDecimalInput(a), normalizeDecimalInput(b)];
  if (left === right) return true;
  return left !== "" && right !== "" && Number(left) === Number(right);
}

/**
 * How many values differ from the ones behind the current result. "8" and "8,0" are the same value.
 * Currency is left out: it only changes how amounts are displayed, so it never needs a new calculation.
 */
export function countPendingChanges(values: ProjectionValues, calculated: ProjectionValues) {
  return (Object.keys(projectionDefaults) as ProjectionFieldName[])
    .filter((name) => name !== "currency" && !isSameValue(values[name], calculated[name])).length;
}

/** Turn the sentence's text values into the API request. Blank optional fields are omitted. */
export function parseProjectionValues(values: ProjectionValues): CompoundInterestProjectionInput {
  const decimal = (name: ProjectionFieldName) => normalizeDecimalInput(values[name] ?? "");
  const amount = decimal("recurring_contribution.amount");
  const frequency = values["recurring_contribution.frequency"];
  const input: CompoundInterestProjectionInput = {
    initial_principal: decimal("initial_principal"),
    duration_years: Number(decimal("duration_years")),
    expected_annual_return_percent: decimal("expected_annual_return_percent"),
    annual_fee_percent: decimal("annual_fee_percent"),
    expected_annual_inflation_percent: decimal("expected_annual_inflation_percent"),
    scenario_range_percentage_points: decimal("scenario_range_percentage_points"),
  };
  if (amount !== "" && Number(amount) > 0) {
    input.recurring_contribution = {
      amount,
      frequency: frequency === "quarterly" || frequency === "annual" ? frequency : "monthly",
      timing: values["recurring_contribution.timing"] === "end" ? "end" : "beginning",
      ...(decimal("recurring_contribution.annual_increase_percent") === "" ? {} : { annual_increase_percent: decimal("recurring_contribution.annual_increase_percent") }),
    };
  }
  return input;
}

/** Validate the sentence values. Returns one message per invalid field; an empty object means valid. */
export function validateProjectionValues(values: ProjectionValues, messages: ProjectionFormMessages): ProjectionFieldErrors {
  const errors: ProjectionFieldErrors = {};
  for (const name of decimalFields) {
    const bounds = projectionBounds[name];
    const raw = (values[name] ?? "").trim();
    const normalized = normalizeDecimalInput(raw);
    const numeric = Number(normalized);
    // The contribution may be blank: that means no recurring contributions.
    const optional = name === "recurring_contribution.amount" || name === "recurring_contribution.annual_increase_percent";
    if (raw === "") {
      if (!optional) errors[name] = messages.decimalInput;
      continue;
    }
    // Money accepts at most cents: a three-digit suffix such as 50,000 is ambiguous,
    // so reject it rather than silently treating grouped thousands as a decimal.
    const money = name === "initial_principal" || name === "recurring_contribution.amount";
    const fraction = normalized.split(".")[1] ?? "";
    const invalid = !isValidDecimalInput(raw) || !Number.isFinite(numeric) || numeric < bounds.min || numeric > bounds.max ||
      (name === "duration_years" ? !Number.isInteger(numeric) : fraction.length > (money ? 2 : 4));
    if (invalid) errors[name] = messages.decimalInput;
  }

  const expected = Number(normalizeDecimalInput(values.expected_annual_return_percent));
  const spread = Number(normalizeDecimalInput(values.scenario_range_percentage_points));
  if (!errors.expected_annual_return_percent && !errors.scenario_range_percentage_points && (expected - spread < -50 || expected + spread > 50)) {
    errors.scenario_range_percentage_points = messages.decimalInput;
  }

  const amount = Number(normalizeDecimalInput(values["recurring_contribution.amount"]));
  const principal = Number(normalizeDecimalInput(values.initial_principal));
  if (!errors.initial_principal && !errors["recurring_contribution.amount"] && (!(amount > 0)) && !(principal > 0)) {
    errors.initial_principal = messages.missingPrincipal;
  }
  return errors;
}
