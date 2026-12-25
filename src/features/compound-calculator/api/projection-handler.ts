import { fetchProjection, isRecord } from "@/features/compound-calculator/api/compound-interest";
import { getCompoundInterestEndpoint } from "@/features/compound-calculator/api/compound-interest-endpoint";
import type { CompoundInterestProjectionInput } from "@/features/compound-calculator/types/compound-interest";

function parseInput(value: unknown): CompoundInterestProjectionInput | null {
  if (!isRecord(value) || typeof value.initial_principal !== "string" ||
      typeof value.duration_years !== "number" || typeof value.expected_annual_return_percent !== "string") return null;
  const money = /^(?:0|[1-9]\d*)(?:\.\d+)?$/;
  // Matches the live API/OpenAPI percentage string schema (up to four fractional digits).
  const percent = /^-?(?:0|[1-9]\d*)(?:\.\d{1,4})?$/;
  const allowed = ["initial_principal", "duration_years", "expected_annual_return_percent", "recurring_contribution", "annual_fee_percent", "expected_annual_inflation_percent", "scenario_range_percentage_points"];
  if (Object.keys(value).some((key) => !allowed.includes(key)) || !money.test(value.initial_principal) || !percent.test(value.expected_annual_return_percent) || !Number.isInteger(value.duration_years)) return null;
  for (const key of ["annual_fee_percent", "expected_annual_inflation_percent", "scenario_range_percentage_points"]) {
    if (key in value && (typeof value[key] !== "string" || !percent.test(value[key]))) return null;
  }
  const stringField = (key: string) => typeof value[key] === "string" ? value[key] : undefined;
  const contribution = value.recurring_contribution;
  if (contribution !== undefined && !isRecord(contribution)) return null;
  let recurringContribution: CompoundInterestProjectionInput["recurring_contribution"];
  if (isRecord(contribution)) {
    const amount = contribution.amount;
    const frequency = contribution.frequency;
    const timing = contribution.timing;
    if (Object.keys(contribution).some((key) => !["amount", "frequency", "timing", "annual_increase_percent"].includes(key)) ||
        typeof amount !== "string" || !money.test(amount) || (frequency !== "monthly" && frequency !== "quarterly" && frequency !== "annual") ||
        (timing !== undefined && timing !== "beginning" && timing !== "end") ||
        ("annual_increase_percent" in contribution && (typeof contribution.annual_increase_percent !== "string" || !percent.test(contribution.annual_increase_percent)))) return null;
    recurringContribution = {
      amount,
      frequency,
      ...(timing === undefined ? {} : { timing }),
      ...(typeof contribution.annual_increase_percent === "string" ? { annual_increase_percent: contribution.annual_increase_percent } : {}),
    };
  }
  return {
    initial_principal: value.initial_principal,
    duration_years: value.duration_years,
    expected_annual_return_percent: value.expected_annual_return_percent,
    ...(recurringContribution === undefined ? {} : { recurring_contribution: recurringContribution }),
    ...(stringField("annual_fee_percent") === undefined ? {} : { annual_fee_percent: stringField("annual_fee_percent") }),
    ...(stringField("expected_annual_inflation_percent") === undefined ? {} : { expected_annual_inflation_percent: stringField("expected_annual_inflation_percent") }),
    ...(stringField("scenario_range_percentage_points") === undefined ? {} : { scenario_range_percentage_points: stringField("scenario_range_percentage_points") }),
  };
}

export async function handleProjectionRequest(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid-request" }, { status: 400 });
  }
  const input = parseInput(body);
  if (!input) return Response.json({ error: "invalid-request" }, { status: 400 });

  try {
    return Response.json(await fetchProjection(input, getCompoundInterestEndpoint("projections")));
  } catch (error) {
    if (error instanceof Error && error.message === "invalid-input") {
      return Response.json({ error: "invalid-input" }, { status: 422 });
    }
    if (error instanceof Error && error.message === "rate-limited") {
      return Response.json({ error: "rate-limited" }, { status: 429 });
    }
    return Response.json({ error: "projection-failed" }, { status: 502 });
  }
}
