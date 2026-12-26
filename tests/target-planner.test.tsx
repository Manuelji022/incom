import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { TargetPlanner } from "@/features/compound-calculator/components/target-planner";
import { ProjectionScenarioView } from "@/features/compound-calculator/components/projection-scenario-view";
import { getDictionary } from "@/lib/i18n";
import { getTargetText } from "@/features/compound-calculator/lib/target-i18n";
import { mockTarget } from "@/features/compound-calculator/lib/mock-target";
import { readTargetSession, targetSessionKey } from "@/features/compound-calculator/lib/target-session";
import fixture from "./fixtures/target-response.json";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));

vi.mock("@/features/compound-calculator/hooks/use-projection-controller", async () => {
  const { mockProjection } = await import("@/features/compound-calculator/lib/mock-projection");
  const { projectionDefaults } = await import("@/features/compound-calculator/lib/projection-form");
  return {
    useProjectionController: () => ({
      values: projectionDefaults, updateValue: vi.fn(), errors: {}, projection: mockProjection,
      sample: false, submitting: false, error: false, status: "", formVersion: 0,
      saveBeforeLocaleChange: () => ({ status: "saved" }), retry: vi.fn(),
    }),
  };
});
vi.mock("@/components/header", () => ({ Header: () => null }));

const text = getDictionary("en");
const targetText = getTargetText("en");
const props = { locale: "en" as const, text, targetText };
const mount = () => render(<TargetPlanner {...props} startYear={2026} />);
const parentView = () => <ProjectionScenarioView
  locale="en" startYear={2026} targetText={targetText} dictionary={text}
/>;
const mountParent = () => render(parentView());
/** Edit a sentence value the way a user does: open its card, type, and close it. */
const edit = (name: RegExp, next: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
  const card = screen.getByRole("dialog");
  fireEvent.change(within(card).getByRole("textbox"), { target: { value: next } });
  fireEvent.click(within(card).getByRole("button", { name: "Done" }));
};
const recalculate = () => fireEvent.click(screen.getByRole("button", { name: text.projection.pending.recalculate }));
const pick = (name: string, next: string) => fireEvent.change(screen.getByRole("combobox", { name }), { target: { value: next } });
const figure = () => document.querySelector("[data-slot='result-figure']")?.textContent;
const sent = (mock: ReturnType<typeof vi.fn>, call = 0) => JSON.parse(mock.mock.calls[call]![1].body);
const problem = (status: number, detail: string, errors: { field: string; reason: string }[] = []) =>
  Response.json({ type: "about:blank", title: "Invalid inputs", status, detail, instance: "/api/v1/compound-interest/targets", code: "VALIDATION_ERROR", errors }, { status, headers: { "Content-Type": "application/problem+json" } });

beforeEach(() => {
  sessionStorage.clear();
  window.history.replaceState(null, "", "/en");
  window.matchMedia = vi.fn().mockImplementation(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("target page", () => {
  it("answers with the contribution as the page heading and says it is an example", () => {
    mount();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("You would need to add €1,914 per month");
    expect(screen.getByRole("status").textContent).toContain(targetText.sampleHint);
    expect(screen.getByRole("button", { name: "Target amount: €1,000,000" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Starting amount: €10,000" })).toBeTruthy();
  });

  it("compares the three contributions and switches the page to the chosen outlook", () => {
    mount();
    const outlooks = screen.getByRole("group", { name: text.projection.outlook.label });
    expect(within(outlooks).getByRole("radio", { name: /Cautious 5%.*€2,422\s*\/\s*month/ })).toBeTruthy();
    fireEvent.click(within(outlooks).getByRole("radio", { name: /Optimistic 9%.*€1,494\s*\/\s*month/ }));
    expect(figure()).toBe("€1,494");
  });

  it("draws the goal and marks the years growth overtakes and the target is reached", () => {
    mount();
    expect(screen.getByText("Your target · €1,000,000")).toBeTruthy();
    expect(document.querySelector("[data-slot='growth-curve-base']")).toBeTruthy();
    const moments = Array.from(document.querySelectorAll("[data-moment]")).map((row) => row.textContent);
    expect(moments).toHaveLength(2);
    expect(moments[0]).toContain("2045");
    expect(moments[0]).toContain(text.projection.table.overtakes);
    expect(moments[1]).toContain("2046");
    expect(moments[1]).toContain(targetText.reached);
  });

  it("keeps what was put in plus growth equal to the balance in every sample year", () => {
    for (const scenario of mockTarget.scenarios) for (const point of scenario.annual_points) {
      const parts = Number(point.initial_principal) + Number(point.cumulative_contributions) + Number(point.cumulative_investment_growth);
      expect(Math.abs(parts - Number(point.nominal_balance))).toBeLessThan(0.02);
    }
  });

  it.each(["projection", "target"] as const)("opens the %s calculator from an explicit menu URL instead of the saved mode", async (mode) => {
    sessionStorage.setItem("incom:calculator-mode:v1", mode === "projection" ? "target" : "projection");
    window.history.replaceState(null, "", `/en?mode=${mode}`);
    mountParent();
    const slot = mode === "target" ? "target-sentence-view" : "projection-sentence-view";
    await waitFor(() => expect(document.querySelector("main#main-content")?.querySelector(`[data-slot='${slot}']`)).toBeTruthy());
    expect(document.querySelector<HTMLElement>("main#main-content")?.hidden).toBe(false);
    expect(document.querySelectorAll("main#main-content")).toHaveLength(1);
    expect(sessionStorage.getItem("incom:calculator-mode:v1")).toBe(mode);
    await waitFor(() => expect(document.activeElement).toBe(document.getElementById("main-content")));
  });

  it("returns to projection when browser Back reaches the plain route", async () => {
    window.history.replaceState(null, "", "/en?mode=target");
    const view = mountParent();
    await waitFor(() => expect(document.querySelector("main#main-content [data-slot='target-sentence-view']")).toBeTruthy());
    window.history.replaceState(null, "", "/en");
    fireEvent.popState(window);
    view.rerender(parentView());
    await waitFor(() => expect(document.querySelector("main#main-content [data-slot='projection-sentence-view']")).toBeTruthy());
  });

  it("keeps edits when switching calculators through menu URLs", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(fixture)));
    window.history.replaceState(null, "", "/en?mode=target");
    const view = mountParent();
    await waitFor(() => expect(document.querySelector("main#main-content [data-slot='target-sentence-view']")).toBeTruthy());
    edit(/^Target amount/, "125000");
    for (const mode of ["projection", "target"]) {
      window.history.pushState(null, "", `/en?mode=${mode}`);
      view.rerender(parentView());
      await waitFor(() => expect(document.querySelector(`main#main-content [data-slot='${mode}-sentence-view']`)).toBeTruthy());
    }
    expect(screen.getByRole("button", { name: "Target amount: €125,000" })).toBeTruthy();
  });

  it("on touch, ends Next at the page's own last value instead of the hidden calculator's", async () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({ matches: query.includes("coarse"), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    window.history.replaceState(null, "", "/en?mode=target");
    mountParent();
    await waitFor(() => expect(document.querySelector("main#main-content [data-slot='target-sentence-view']")).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: /^Outlook spread/ }));
    expect(within(screen.getByRole("dialog")).getByRole("button", { name: "Done" })).toBeTruthy();
  });

  it("recalculates only on click after multiple edits, with exact decimals, and dims the old figure until then", async () => {
    let resolve!: (response: Response) => void;
    const mock = vi.fn().mockImplementation(() => new Promise<Response>((done) => { resolve = done; }));
    vi.stubGlobal("fetch", mock); mount();
    edit(/^Target amount/, "100000.001234567890123456");
    edit(/^Years/, "2");
    expect(screen.getByRole("heading", { level: 1 }).getAttribute("aria-busy")).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 450));
    expect(mock).not.toHaveBeenCalled();
    recalculate();
    expect(screen.getByRole("heading", { level: 1 }).getAttribute("aria-busy")).toBe("true");
    await waitFor(() => expect(mock).toHaveBeenCalledTimes(1));
    expect(sent(mock)).toEqual({ target_amount: "100000.001234567890123456", initial_principal: "10000", duration_years: 2, expected_annual_return_percent: "7", contribution_plan: { frequency: "monthly", annual_increase_percent: "0" }, annual_fee_percent: "0.08", expected_annual_inflation_percent: "2.5", scenario_range_percentage_points: "2" });
    await act(async () => resolve(Response.json(fixture)));
    expect(figure()).toBe("€3,902");
    expect(screen.getByRole("heading", { level: 1 }).getAttribute("aria-busy")).toBeNull();
    expect(screen.queryByText(targetText.sampleHint)).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(2); // Today and the final year.
  });

  it("ignores an answer that arrives after a newer edit", async () => {
    const resolvers: ((response: Response) => void)[] = [];
    const mock = vi.fn().mockImplementation(() => new Promise<Response>((done) => { resolvers.push(done); }));
    vi.stubGlobal("fetch", mock); mount();
    edit(/^Target amount/, "100000");
    recalculate();
    await waitFor(() => expect(mock).toHaveBeenCalledTimes(1));
    edit(/^Target amount/, "200000");
    await act(async () => resolvers[0]!(Response.json(fixture)));
    expect(figure()).toBe("€1,914");
    recalculate();
    await waitFor(() => expect(mock).toHaveBeenCalledTimes(2));
    await act(async () => resolvers[1]!(Response.json(fixture)));
    expect(figure()).toBe("€3,902");
  });

  it("asks for a target in today's money and then says what that is in the final year", async () => {
    const real = structuredClone(fixture);
    real.resolved_inputs.target_basis = "real";
    real.resolved_inputs.nominal_target_amount = "105062.50";
    const mock = vi.fn().mockResolvedValue(Response.json(real));
    vi.stubGlobal("fetch", mock); mount();
    expect(screen.getByRole("option", { name: "2046 euros" })).toBeTruthy();
    pick(targetText.basis, "real");
    recalculate();
    await waitFor(() => expect(figure()).toBe("€3,902"));
    expect(sent(mock).target_basis).toBe("real");
    expect(document.body.textContent).toContain("Your target will be about €105,063 in 2028");
  });

  it("relabels amounts for another currency without recalculating", async () => {
    const mock = vi.fn(); vi.stubGlobal("fetch", mock); mount();
    pick(text.projection.fields.currency, "USD");
    expect(figure()).toBe("US$1,914");
    expect(screen.getByRole("option", { name: "2046 dollars" })).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 450));
    expect(mock).not.toHaveBeenCalled();
  });

  it("marks invalid values, sends nothing, and frees the language switch", async () => {
    const onStatusChange = vi.fn();
    const mock = vi.fn(); vi.stubGlobal("fetch", mock);
    render(<TargetPlanner {...props} startYear={2026} onStatusChange={onStatusChange} />);
    edit(/^Years/, "101"); edit(/^Expected return/, "50");
    recalculate();
    expect(await screen.findByText(text.validationMessages.decimalInput)).toBeTruthy();
    expect(screen.getByText(targetText.scenarioRange)).toBeTruthy();
    expect(mock).not.toHaveBeenCalled();
    expect(onStatusChange).toHaveBeenLastCalledWith({ submitting: false });
  });

  it.each([400, 422])("shows a %s problem in the banner and beside its value, then retries", async (status) => {
    const mock = vi.fn().mockResolvedValueOnce(problem(status, "The target cannot be reached.", [{ field: "target_amount", reason: "Reduce the target." }])).mockResolvedValueOnce(Response.json(fixture));
    vi.stubGlobal("fetch", mock); mount();
    edit(/^Target amount/, "50000");
    recalculate();
    expect(await screen.findByText(targetText.invalid)).toBeTruthy();
    expect(screen.getByText(text.validationMessages.moneyInput)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: text.retry }));
    await waitFor(() => expect(figure()).toBe("€3,902"));
    expect(screen.queryByText(text.validationMessages.moneyInput)).toBeNull();
  });

  it.each(["500", "network", "malformed"])("uses a friendly generic error for %s", async (kind) => {
    const mock = vi.fn();
    if (kind === "network") mock.mockRejectedValue(new TypeError("Network down"));
    else if (kind === "malformed") mock.mockResolvedValue(new Response("not json"));
    else mock.mockResolvedValue(problem(500, "private stack trace"));
    vi.stubGlobal("fetch", mock); mount();
    edit(/^Target amount/, "50000");
    recalculate();
    expect((await screen.findByRole("alert")).textContent).toContain(targetText.failed);
    expect(screen.queryByText(/private stack trace/)).toBeNull();
  });

  it("localizes rate limits and does not expose upstream English details in Spanish", async () => {
    const es = getDictionary("es"); const targetEs = getTargetText("es");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(problem(429, "Private English detail")));
    render(<TargetPlanner locale="es" text={es} targetText={targetEs} startYear={2026} />);
    fireEvent.click(screen.getByRole("button", { name: /^Años/ }));
    fireEvent.change(within(screen.getByRole("dialog")).getByRole("textbox"), { target: { value: "2" } });
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Listo" }));
    fireEvent.click(screen.getByRole("button", { name: es.projection.pending.recalculate }));
    expect((await screen.findByRole("alert")).textContent).toContain(targetEs.rateLimited);
    expect(screen.queryByText(/Private English/)).toBeNull();
  });

  it("keeps post-calculation target drafts and currency when remounted", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(fixture)));
    const view = mount();
    edit(/^Years/, "2"); recalculate();
    await waitFor(() => expect(figure()).toBe("€3,902"));
    edit(/^Years/, "30"); pick(text.projection.fields.currency, "USD");
    await waitFor(() => expect(JSON.parse(sessionStorage.getItem(targetSessionKey)!).values.currency).toBe("USD"));
    view.unmount(); mount();
    expect(await screen.findByRole("button", { name: "Years: 30" })).toBeTruthy();
    expect(figure()).toBe("US$3,902");
  });

  it("persists a currency changed while a request is running", async () => {
    let resolve!: (response: Response) => void;
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((done) => { resolve = done; })));
    mount(); edit(/^Years/, "2"); recalculate();
    pick(text.projection.fields.currency, "USD");
    await act(async () => resolve(Response.json(fixture)));
    await waitFor(() => expect(JSON.parse(sessionStorage.getItem(targetSessionKey)!).values.currency).toBe("USD"));
  });

  it("localizes target validation errors rather than displaying server reasons", async () => {
    const es = getDictionary("es"); const targetEs = getTargetText("es");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(problem(422, "English detail", [{ field: "target_amount", reason: "English reason" }])));
    render(<TargetPlanner locale="es" text={es} targetText={targetEs} startYear={2026} />);
    fireEvent.click(screen.getByRole("button", { name: /^Años/ }));
    fireEvent.change(within(screen.getByRole("dialog")).getByRole("textbox"), { target: { value: "2" } });
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Listo" }));
    fireEvent.click(screen.getByRole("button", { name: es.projection.pending.recalculate }));
    expect(await screen.findByText(targetEs.invalid)).toBeTruthy();
    expect(screen.getByText(es.validationMessages.moneyInput)).toBeTruthy();
    expect(screen.queryByText(/English/)).toBeNull();
  });

  it("normalizes unknown stored currencies", () => {
    sessionStorage.setItem(targetSessionKey, JSON.stringify({ values: { currency: "XYZ" }, result: null, stale: false }));
    expect(readTargetSession()?.values.currency).toBe("EUR");
  });

  it("moves focus to the target main while recalculating", async () => {
    let resolve!: (response: Response) => void;
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((done) => { resolve = done; })));
    mount(); edit(/^Years/, "2");
    const button = screen.getByRole("button", { name: text.projection.pending.recalculate });
    button.focus(); fireEvent.click(button);
    expect(document.activeElement).toBe(document.querySelector("main"));
    await act(async () => resolve(Response.json(fixture)));
    expect(document.activeElement).toBe(document.querySelector("main"));
  });

  it("restores the last run in this tab, without submitting a restored draft", async () => {
    const saveRef = { current: () => false };
    const mock = vi.fn().mockImplementation(async () => Response.json(fixture));
    vi.stubGlobal("fetch", mock);
    render(<TargetPlanner {...props} startYear={2026} saveRef={saveRef} />);
    edit(/^Target amount/, "123456.78900");
    recalculate();
    await waitFor(() => expect(figure()).toBe("€3,902"));
    await waitFor(() => expect(saveRef.current()).toBe(true));
    cleanup(); mount();
    await waitFor(() => expect(screen.getByRole("button", { name: "Target amount: €123,456.78900" })).toBeTruthy());
    expect(figure()).toBe("€3,902");
    expect(mock).toHaveBeenCalledTimes(1);
    cleanup();
    const saved = JSON.parse(sessionStorage.getItem(targetSessionKey)!);
    expect(saved.values.target_amount).toBe("123456.78900");
    sessionStorage.setItem(targetSessionKey, JSON.stringify({ ...saved, stale: true }));
    mount();
    await screen.findByRole("button", { name: text.projection.pending.recalculate });
    expect(mock).toHaveBeenCalledTimes(1);
    recalculate();
    await waitFor(() => expect(mock).toHaveBeenCalledTimes(2));
  });

  it("says so when the starting amount is enough on its own", async () => {
    const enough = structuredClone(fixture);
    enough.scenarios[1]!.required_contribution_amount = "0.00";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(enough))); mount();
    edit(/^Starting amount/, "900000");
    recalculate();
    expect(await screen.findByText(targetText.zero)).toBeTruthy();
    expect(figure()).toBe("€0");
  });

  it("reads naturally in Spanish and always groups thousands", () => {
    render(<TargetPlanner locale="es" startYear={2026} text={getDictionary("es")} targetText={getTargetText("es")} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent?.replace(/\s/g, " ")).toBe("Tendrías que aportar 1.914 € al mes");
    expect(screen.getByRole("option", { name: "euros de 2046" })).toBeTruthy();
  });
});
