import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GrowthPanel } from "@/features/compound-calculator/components/growth-panel";
import { ProjectionSentenceView } from "@/features/compound-calculator/components/projection-sentence-view";
import { TargetSentenceView } from "@/features/compound-calculator/components/target-sentence-view";
import { mockProjection } from "@/features/compound-calculator/lib/mock-projection";
import { projectionDefaults } from "@/features/compound-calculator/lib/projection-form";
import { targetDefaults } from "@/features/compound-calculator/lib/target-form";
import { getTargetText } from "@/features/compound-calculator/lib/target-i18n";
import { getDictionary } from "@/lib/i18n";
import fixture from "./fixtures/target-response.json";
import type { TargetResponse } from "@/features/compound-calculator/types/compound-interest-target";

beforeEach(() => { window.matchMedia = vi.fn().mockImplementation(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })); });
afterEach(() => cleanup());
describe("calculator output regressions", () => {
  it("positions intermediate years at their actual chart proportions", () => {
    const point = mockProjection.scenarios[1]!.annual_points[0]!;
    render(<GrowthPanel locale="en" text={getDictionary("en").projection} outlook="expected" points={[point, { ...point, year: 50 }]} startYear={2026} max={100000} money={String} />);
    expect(screen.getByText("Year 2031").getAttribute("style")).toContain("left: 10%");
    expect(screen.getByText("Year 2046").getAttribute("style")).toContain("left: 40%");
  });
  it("shows target and principal precision in the localized sentence without rounding", () => {
    const result = structuredClone(fixture) as TargetResponse;
    render(<TargetSentenceView locale="es" text={getDictionary("es").projection} targetText={getTargetText("es")} values={{ ...targetDefaults, target_amount: "12345.6789", initial_principal: "-0,0000" }} errors={{}} onValueChange={vi.fn()} result={result} stale={false} startYear={2026} />);
    expect(document.body.textContent).toContain("12.345,6789");
    expect(document.body.textContent).toContain("0 €");
    expect(document.body.textContent).not.toContain("−0");
  });
  it("displays exact target percentages and localized outlook rates", () => {
    const result = structuredClone(fixture) as TargetResponse;
    result.scenarios[1]!.annual_return_percent = "7.5";
    render(<TargetSentenceView locale="es" text={getDictionary("es").projection} targetText={getTargetText("es")} values={{ ...targetDefaults, annual_fee_percent: "0.075" }} errors={{}} onValueChange={vi.fn()} result={result} stale={false} startYear={2026} />);
    expect(document.body.textContent).toContain("0,075%");
    expect(document.body.textContent).toContain("7,5%");
  });
  it("localizes projection outlook rates", () => {
    const projection = structuredClone(mockProjection);
    projection.scenarios[1]!.annual_return_percent = "7.5";
    render(<ProjectionSentenceView locale="es" text={getDictionary("es").projection} values={projectionDefaults} errors={{}} onValueChange={vi.fn()} projection={projection} startYear={2026} pendingCount={0} submitting={false} onRecalculate={vi.fn().mockResolvedValue("success")} onDiscard={vi.fn()} />);
    expect(document.body.textContent).toContain("7,5%");
  });
});
