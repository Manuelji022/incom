import { describe, expect, it } from "vitest";

import {
  parseProjectionValues,
  projectionDefaults,
  validateProjectionValues,
} from "@/features/compound-calculator/lib/projection-form";
import { getDictionary } from "@/lib/i18n";

const messages = getDictionary("en").validationMessages;

describe("projection values", () => {
  it("parses the sentence defaults into the API request, including contribution timing", () => {
    expect(parseProjectionValues(projectionDefaults)).toEqual({
      initial_principal: "40000",
      recurring_contribution: { amount: "1000", frequency: "monthly", timing: "beginning", annual_increase_percent: "2" },
      duration_years: 25,
      expected_annual_return_percent: "8",
      annual_fee_percent: "0.05",
      expected_annual_inflation_percent: "2",
      scenario_range_percentage_points: "2",
    });
  });

  it("omits the recurring contribution when the amount is blank or zero", () => {
    expect(parseProjectionValues({ ...projectionDefaults, "recurring_contribution.amount": "" })).not.toHaveProperty("recurring_contribution");
    expect(parseProjectionValues({ ...projectionDefaults, "recurring_contribution.amount": "0" })).not.toHaveProperty("recurring_contribution");
  });

  it("reads a decimal comma without converting through a float and canonicalizes signed zero", () => {
    expect(parseProjectionValues({ ...projectionDefaults, annual_fee_percent: "0,08" }).annual_fee_percent).toBe("0.08");
    expect(parseProjectionValues({ ...projectionDefaults, annual_fee_percent: "-0,0000" }).annual_fee_percent).toBe("0");
    expect(parseProjectionValues({ ...projectionDefaults, initial_principal: "-0" }).initial_principal).toBe("0");
  });

  it("accepts the defaults and fractional percentages but rejects values outside their bounds",  () => {
    expect(validateProjectionValues(projectionDefaults, messages)).toEqual({});
    expect(validateProjectionValues({ ...projectionDefaults, duration_years: "0" }, messages)).toEqual({ duration_years: messages.decimalInput });
    expect(validateProjectionValues({ ...projectionDefaults, duration_years: "2.5" }, messages)).toEqual({ duration_years: messages.decimalInput });
    expect(validateProjectionValues({ ...projectionDefaults, annual_fee_percent: "11" }, messages)).toEqual({ annual_fee_percent: messages.decimalInput });
    expect(validateProjectionValues({ ...projectionDefaults, annual_fee_percent: "0.005" }, messages)).toEqual({});
    expect(validateProjectionValues({ ...projectionDefaults, annual_fee_percent: "0.07501" }, messages)).toHaveProperty("annual_fee_percent");
  });

  it("requires an initial amount when there are no contributions", () => {
    const errors = validateProjectionValues({ ...projectionDefaults, initial_principal: "0", "recurring_contribution.amount": "" }, messages);
    expect(errors).toEqual({ initial_principal: messages.missingPrincipal });
  });

  it("lets a blank contribution through, since it means none", () => {
    expect(validateProjectionValues({ ...projectionDefaults, "recurring_contribution.amount": "" }, messages)).toEqual({});
  });
});
