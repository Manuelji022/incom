// @vitest-environment node
import { describe, expect, it, vi, afterEach } from "vitest";
import { countPendingChanges, projectionDefaults, validateProjectionValues, parseProjectionValues } from "@/features/compound-calculator/lib/projection-form";
import { targetDefaults, validateTargetValues } from "@/features/compound-calculator/lib/target-form";
import { handleProjectionRequest } from "@/features/compound-calculator/api/projection-handler";
import { POST as targetPost } from "@/app/api/compound-interest/targets/route";
import { getDictionary } from "@/lib/i18n";
import { mockProjection } from "@/features/compound-calculator/lib/mock-projection";
import { fetchProjection, parseProjectionResponse } from "@/features/compound-calculator/api/compound-interest";
import { getTotalInvested } from "@/features/compound-calculator/lib/projection-point-metrics";

const messages = getDictionary("en").validationMessages;
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
describe("calculator regressions", () => {
  it("preserves supported projection assumptions and contribution timing", async () => {
    vi.stubEnv("OLIVE_CAP_API_URL", "https://example.com");
    const fetch = vi.fn().mockResolvedValue(Response.json(mockProjection)); vi.stubGlobal("fetch", fetch);
    const input = parseProjectionValues({ ...projectionDefaults, "recurring_contribution.timing": "end" });
    const response = await handleProjectionRequest(new Request("http://localhost", { method: "POST", body: JSON.stringify(input) }));
    expect(response.status).toBe(200);
    expect(JSON.parse(fetch.mock.calls[0]![1].body)).toEqual(input);
    expect(input.recurring_contribution?.timing).toBe("end");
  });
  it("counts initial principal in invested money and equivalent decimals as unchanged", () => {
    expect(getTotalInvested({ ...mockProjection.scenarios[0]!.annual_points[0]!, initial_principal: "1000", cumulative_contributions: "250" })).toBe(1250);
    expect(countPendingChanges({ ...projectionDefaults, expected_annual_return_percent: "8,0" }, projectionDefaults)).toBe(0);
    expect(validateProjectionValues({ ...projectionDefaults, annual_fee_percent: "0.07" }, messages)).toEqual({});
  });
  it.each([[429, "rate-limited"], [400, "invalid-input"], [422, "invalid-input"]])("maps projection HTTP %i", async (status, error) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("error", { status })));
    await expect(fetchProjection(parseProjectionValues(projectionDefaults))).rejects.toThrow(error);
  });
  it("rejects repeated scenario names", () => {
    const response = structuredClone(mockProjection);
    response.scenarios[1]!.name = "low";
    expect(() => parseProjectionResponse(response)).toThrow("invalid-response");
  });
  it("rejects blank monetary response values", () => {
    const response = structuredClone(mockProjection);
    response.scenarios[1]!.annual_points.at(-1)!.nominal_balance = "";
    expect(() => parseProjectionResponse(response)).toThrow("invalid-response");
  });
  it("rejects ambiguous grouped money but accepts decimal comma percentages", () => {
    for (const raw of ["50,000", "50.000", "1,000,000"]) expect(validateProjectionValues({ ...projectionDefaults, initial_principal: raw }, messages)).toHaveProperty("initial_principal");
    expect(validateTargetValues({ ...targetDefaults, target_amount: "500,000" }, { decimalInput: "invalid", scenarioRange: "invalid" })).toHaveProperty("target_amount");
    expect(validateProjectionValues({ ...projectionDefaults, annual_fee_percent: "0,08" }, messages)).toEqual({});
  });
  it("accepts large cents and fractional percent inputs but rejects beyond the API's four-place contract", () => {
    expect(validateProjectionValues({ ...projectionDefaults, initial_principal: "894784.94", expected_annual_return_percent: "7.25", annual_fee_percent: "0.075", expected_annual_inflation_percent: "2.75", scenario_range_percentage_points: "1.25" }, messages)).toEqual({});
    expect(validateProjectionValues({ ...projectionDefaults, annual_fee_percent: "0.07501" }, messages)).toHaveProperty("annual_fee_percent");
  });
  it("canonicalizes otherwise valid numeric syntax", () => {
    expect(parseProjectionValues({ ...projectionDefaults, initial_principal: "0040000", expected_annual_return_percent: "+.5" })).toMatchObject({ initial_principal: "40000", expected_annual_return_percent: "0.5" });
    expect(parseProjectionValues({ ...projectionDefaults, initial_principal: "-0,0000", expected_annual_return_percent: "-0" })).toMatchObject({ initial_principal: "0", expected_annual_return_percent: "0" });
  });
  it("rejects percentage precision the upstream contract does not support", async () => {
    vi.stubEnv("OLIVE_CAP_API_URL", "https://example.com");
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    const response = await handleProjectionRequest(new Request("http://localhost", { method: "POST", body: JSON.stringify({ initial_principal: "10000", duration_years: 20, expected_annual_return_percent: "7.12345" }) }));
    expect(response.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("rejects unknown and incorrectly typed proxy fields without forwarding", async () => {
    vi.stubEnv("OLIVE_CAP_API_URL", "https://example.com");
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    for (const extra of [{ annual_fee_percent: 5 }, { expected_annual_inflation_percent: null }, { surprise: "1" }, { recurring_contribution: { amount: "1", frequency: "monthly", annual_increase_percent: 1 } }]) {
      const response = await handleProjectionRequest(new Request("http://localhost", { method: "POST", body: JSON.stringify({ initial_principal: "10000", duration_years: 20, expected_annual_return_percent: "7", ...extra }) }));
      expect(response.status).toBe(400);
    }
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each(["too many requests", '{"detail":"limited"}'])("preserves target rate limiting with body %s", async (body) => {
    vi.stubEnv("OLIVE_CAP_API_URL", "https://example.com");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status: 429 })));
    const response = await targetPost(new Request("http://localhost", { method: "POST", body: JSON.stringify({ target_amount: "10000", initial_principal: "1000", duration_years: 20, expected_annual_return_percent: "7", contribution_plan: { frequency: "monthly" } }) }));
    expect(response.status).toBe(429);
  });
});
