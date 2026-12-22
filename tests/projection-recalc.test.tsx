import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

const frequency = (locale: "en" | "es" = "en") => screen.getByRole("combobox", { name: getDictionary(locale).projection.fields.frequency });
const timing = () => screen.getByRole("combobox", { name: getDictionary("en").projection.fields.timing });
const recalculate = () => screen.getByRole("button", { name: "Recalculate" });
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 500)));

/** Type into a value's stepper card and close it. */
function editValue(name: RegExp, value: string) {
  fireEvent.click(screen.getByRole("button", { name }));
  const card = screen.getByRole("dialog");
  fireEvent.change(within(card).getByRole("textbox"), { target: { value } });
  fireEvent.click(within(card).getByRole("button", { name: "Done" }));
}

describe("projection recalculation", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.matchMedia = vi.fn().mockImplementation(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  });

  it("collects several edits and sends them in one request", async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok());
    vi.stubGlobal("fetch", fetchMock);
    render(view("en"));

    fireEvent.change(frequency(), { target: { value: "quarterly" } });
    editValue(/^Years:/, "30");
    await settle();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText("2 changes")).toBeTruthy();

    // A real click focuses the button; fireEvent does not.
    recalculate().focus();
    fireEvent.click(recalculate());
    await waitFor(() => expect(screen.queryByRole("button", { name: "Recalculate" })).toBeNull());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(body).toMatchObject({ duration_years: 30, recurring_contribution: { frequency: "quarterly" } });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 })));
  });

  it("drops a change when the value goes back to the calculated one", () => {
    vi.stubGlobal("fetch", vi.fn());
    render(view("en"));
    fireEvent.change(frequency(), { target: { value: "quarterly" } });
    expect(screen.getByText("1 change")).toBeTruthy();
    fireEvent.change(frequency(), { target: { value: "monthly" } });
    expect(screen.queryByText(/change/)).toBeNull();
  });

  it("discards edits without a request and keeps the display currency", () => {
    vi.stubGlobal("fetch", vi.fn());
    render(view("en"));
    const currency = () => screen.getByRole("combobox", { name: "Display currency" }) as HTMLSelectElement;
    fireEvent.change(currency(), { target: { value: "USD" } });
    // Currency only changes how amounts are shown, so it is not a pending change.
    expect(screen.queryByRole("button", { name: "Recalculate" })).toBeNull();
    fireEvent.change(frequency(), { target: { value: "quarterly" } });
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect((frequency() as HTMLSelectElement).value).toBe("monthly");
    expect(currency().value).toBe("USD");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("waits for the button even after Ctrl or Cmd + Enter", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    render(view("en"));
    fireEvent.keyDown(document.body, { key: "Enter", ctrlKey: true });
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(frequency(), { target: { value: "quarterly" } });
    fireEvent.keyDown(document.body, { key: "Enter", metaKey: true });
    fireEvent.keyDown(document.body, { key: "Enter", ctrlKey: true });
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(recalculate());
    await waitFor(() => expect(screen.queryByText("1 change")).toBeNull());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not call the API with an invalid value and moves focus to it", async () => {
    vi.stubGlobal("fetch", vi.fn());
    render(view("en"));
    editValue(/^Years:/, "500");
    fireEvent.click(recalculate());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Years: 500" })));
    expect(screen.getByRole("alert").textContent).toBe(getDictionary("en").validationMessages.decimalInput);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps an edit made while a request is running as pending, and ignores a second click", async () => {
    let respond: (response: Response) => void = () => undefined;
    const fetchMock = vi.fn().mockImplementation(() => new Promise<Response>((resolve) => { respond = resolve; }));
    vi.stubGlobal("fetch", fetchMock);
    render(view("en"));
    fireEvent.change(frequency(), { target: { value: "quarterly" } });
    fireEvent.click(recalculate());
    fireEvent.click(await screen.findByRole("button", { name: "Calculating…" }));
    fireEvent.change(timing(), { target: { value: "end" } });
    await act(async () => respond(ok()));
    expect(await screen.findByText("1 change")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the edits after a failure and uses the new locale's copy in the banner", async () => {
    const es = getDictionary("es");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(fail()));
    const { rerender } = render(view("en"));
    rerender(view("es"));

    fireEvent.change(frequency("es"), { target: { value: "quarterly" } });
    fireEvent.click(screen.getByRole("button", { name: "Recalcular" }));
    const retry = await screen.findByRole("button", { name: es.retry });
    const alert = retry.closest('[role="alert"]');
    expect(alert?.textContent).toContain(es.unavailable);
    expect(alert?.textContent).not.toContain(getDictionary("en").unavailable);
    expect(screen.getByText("1 cambio")).toBeTruthy();
    expect((frequency("es") as HTMLSelectElement).value).toBe("quarterly");
  });
});
