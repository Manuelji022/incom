import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ProjectionScenarioView } from "@/features/compound-calculator/components/projection-scenario-view";
import { mockProjection } from "@/features/compound-calculator/lib/mock-projection";
import { parseProjectionSession, peekProjectionSession, saveProjectionSession } from "@/features/compound-calculator/lib/projection-session";
import { getTargetText } from "@/features/compound-calculator/lib/target-i18n";
import { getDictionary } from "@/lib/i18n";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/components/header", () => ({ Header: () => null }));
vi.mock("@/features/compound-calculator/components/target-planner", () => ({ TargetPlanner: () => null }));

const storageKey = "incom:projection-session:v1";

function renderCalculator(locale: "en" | "es") {
  const text = getDictionary(locale);
  render(
    <ProjectionScenarioView
      locale={locale}
      startYear={2026}
      targetText={getTargetText(locale)}
      dictionary={text}
    />,
  );
  return text;
}

beforeEach(() => {
  window.sessionStorage.clear();
  window.matchMedia = vi.fn().mockImplementation(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
});

describe("projection session", () => {
  it("keeps a successful run in the tab session so the navigation preview can show it", async () => {
    const text = getDictionary("en");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(mockProjection), { status: 200, headers: { "Content-Type": "application/json" } })));
    renderCalculator("en");

    fireEvent.change(screen.getByRole("combobox", { name: text.projection.fields.frequency }), { target: { value: "quarterly" } });
    fireEvent.click(screen.getByRole("button", { name: text.projection.pending.recalculate }));

    await waitFor(() => expect(window.sessionStorage.getItem(storageKey)).not.toBeNull());
    const session = parseProjectionSession(JSON.parse(window.sessionStorage.getItem(storageKey) ?? "null"));
    expect(session?.destination).toBe("en");
    expect(session?.sample).toBe(false);
    expect(session?.values["recurring_contribution.frequency"]).toBe("quarterly");
  });

  it("restores edits that were not calculated yet as pending changes", async () => {
    const text = getDictionary("en");
    const saved = {
      destination: "en", values: { duration_years: "30" }, calculatedValues: { duration_years: "25" },
      projection: mockProjection, sample: false, selectedName: "expected", currency: "EUR", stale: true, sidebarCollapsed: false,
    };
    window.sessionStorage.setItem(storageKey, JSON.stringify(saved));
    vi.stubGlobal("fetch", vi.fn());
    renderCalculator("en");

    expect(await screen.findByText("1 change")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: text.projection.pending.discard }));
    expect(screen.getByRole("button", { name: "Years: 25" })).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("restores the saved run without taking it, so the menu can still preview it", async () => {
    const text = getDictionary("en");
    const saved = { destination: "en", values: { duration_years: "30" }, projection: mockProjection, sample: false, selectedName: "expected", currency: "EUR", stale: false, sidebarCollapsed: false };
    window.sessionStorage.setItem(storageKey, JSON.stringify(saved));
    vi.stubGlobal("fetch", vi.fn());
    renderCalculator("en");

    await waitFor(() => expect(screen.queryByText(text.sampleData)).toBeNull());
    expect(screen.getByRole("button", { name: "Years: 30" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Recalculate" })).toBeNull();
    expect(window.sessionStorage.getItem(storageKey)).not.toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});

it("keeps locale sessions separate and rejects a mismatched destination", () => {
  const saved = { destination: "en" as const, values: {}, projection: mockProjection, sample: false, selectedName: "expected" as const, currency: "EUR" as const, stale: false, sidebarCollapsed: false };
  expect(saveProjectionSession(saved)).toBe(true);
  expect(peekProjectionSession("es")).toBeNull();
  expect(saveProjectionSession({ ...saved, destination: "es" })).toBe(true);
  expect(peekProjectionSession("en")?.destination).toBe("en");
  expect(peekProjectionSession("es")?.destination).toBe("es");
});
