import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ProjectionScenarioView } from "@/features/compound-calculator/components/projection-scenario-view";
import { mockProjection } from "@/features/compound-calculator/lib/mock-projection";
import { getTargetText } from "@/features/compound-calculator/lib/target-i18n";
import { getDictionary } from "@/lib/i18n";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/components/header", () => ({ Header: () => null }));
vi.mock("@/features/compound-calculator/components/target-planner", () => ({ TargetPlanner: () => null }));

function view(locale: "en" | "es") {
  const text = getDictionary(locale);
  return (
    <ProjectionScenarioView
      locale={locale}
      languageLabel={text.language}
      themeLabel={text.theme}
      startYear={2026}
      targetText={getTargetText(locale)}
      dictionary={text}
      text={{
        sidebar: text.sidebar, header: text.header, chart: text.chart, summary: text.summary, scenarios: text.scenarios,
        unavailable: text.unavailable, rateLimited: text.rateLimited, invalidInputs: text.invalidInputs,
        staleResults: text.staleResults, retry: text.retry, validation: text.validation, resultsReady: text.resultsReady,
        validationMessages: text.validationMessages, sampleData: text.sampleData,
        languageHandoffPending: text.languageHandoffPending, languageHandoffStorage: text.languageHandoffStorage,
      }}
    />
  );
}

const ok = () => new Response(JSON.stringify(mockProjection), { status: 200, headers: { "Content-Type": "application/json" } });
const fail = () => new Response(JSON.stringify({ error: "projection-failed" }), { status: 502, headers: { "Content-Type": "application/json" } });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("projection recalculation", () => {
  it("sends one request per edit and does not loop while the text object changes", async () => {
    window.matchMedia = vi.fn().mockImplementation(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const text = getDictionary("en");
    const fetchMock = vi.fn().mockResolvedValue(ok());
    vi.stubGlobal("fetch", fetchMock);
    const { rerender } = render(view("en"));

    fireEvent.change(screen.getByRole("combobox", { name: text.projection.fields.frequency }), { target: { value: "quarterly" } });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    // Re-render with a new text object (as the page does on each render); no extra request should follow.
    rerender(view("en"));
    await new Promise((resolve) => setTimeout(resolve, 900));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses the new locale's copy for the error banner after a locale change", async () => {
    window.matchMedia = vi.fn().mockImplementation(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const en = getDictionary("en");
    const es = getDictionary("es");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(fail()));
    const { rerender } = render(view("en"));
    rerender(view("es"));

    fireEvent.change(screen.getByRole("combobox", { name: es.projection.fields.frequency }), { target: { value: "quarterly" } });
    const retry = await screen.findByRole("button", { name: es.retry });
    const alert = retry.closest('[role="alert"]');
    expect(alert?.textContent).toContain(es.unavailable);
    expect(alert?.textContent).not.toContain(en.unavailable);
  });
});
