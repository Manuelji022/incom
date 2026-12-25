import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ProjectionScenarioView } from "@/features/compound-calculator/components/projection-scenario-view";
import { mockProjection } from "@/features/compound-calculator/lib/mock-projection";
import { getTargetText } from "@/features/compound-calculator/lib/target-i18n";
import { getDictionary } from "@/lib/i18n";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/components/header", () => ({ Header: () => null }));
vi.mock("@/features/compound-calculator/components/target-planner", () => ({ TargetPlanner: () => null }));

function setPointer(coarse: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("coarse") ? coarse : false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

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

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("projection when the API is unavailable", () => {
  it.each(["en", "es"] as const)("shows the localized error with a retry action and recovers on retry (%s)", async (locale) => {
    setPointer(false);
    const text = getDictionary(locale);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "projection-failed" }), { status: 502, headers: { "Content-Type": "application/json" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify(mockProjection), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    renderCalculator(locale);

    fireEvent.change(screen.getByRole("combobox", { name: text.projection.fields.frequency }), { target: { value: "quarterly" } });
    fireEvent.click(screen.getByRole("button", { name: text.projection.pending.recalculate }));

    const retry = await screen.findByRole("button", { name: text.retry });
    const banner = retry.closest("[data-visible]");
    expect(banner?.textContent).toContain(text.unavailable);
    // The banner is the single announcement: it is role=alert and the sr-only live region stays empty.
    expect(retry.closest('[role="alert"]')).toBe(banner);
    expect(document.querySelector('p[aria-live="polite"]')?.textContent).toBe("");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fireEvent.click(retry);
    await waitFor(() => expect(screen.queryByRole("button", { name: text.retry })).toBeNull());
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("preserves the error reason after an edit during a failed request and keeps retry focus", async () => {
    setPointer(false); const text = getDictionary("en");
    let reject!: (error: Error) => void;
    const fetchMock = vi.fn().mockImplementationOnce(() => new Promise((_resolve, fail) => { reject = fail; })).mockImplementationOnce(() => new Promise(() => {}));
    vi.stubGlobal("fetch", fetchMock); renderCalculator("en");
    const frequency = screen.getByRole("combobox", { name: text.projection.fields.frequency });
    fireEvent.change(frequency, { target: { value: "quarterly" } });
    fireEvent.click(screen.getByRole("button", { name: text.projection.pending.recalculate }));
    fireEvent.change(frequency, { target: { value: "annual" } });
    await act(async () => reject(new Error("network")));
    const retry = await screen.findByRole("button", { name: text.retry });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 400)); });
    expect(retry.closest('[role="alert"]')?.textContent).toContain(text.unavailable);
    retry.focus(); fireEvent.click(retry);
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  });

  it("mounts the error banner right away even when animation frames are paused", async () => {
    setPointer(false);
    const text = getDictionary("en");
    // A hidden or throttled page can hold animation frames; the banner must not wait for one to exist.
    vi.stubGlobal("requestAnimationFrame", () => 0);
    vi.stubGlobal("cancelAnimationFrame", () => undefined);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "projection-failed" }), { status: 502, headers: { "Content-Type": "application/json" } })));
    renderCalculator("en");

    fireEvent.change(screen.getByRole("combobox", { name: text.projection.fields.frequency }), { target: { value: "quarterly" } });
    fireEvent.click(screen.getByRole("button", { name: text.projection.pending.recalculate }));

    const retry = await screen.findByRole("button", { name: text.retry });
    expect(retry.closest('[role="alert"]')?.textContent).toContain(text.unavailable);
  });
});
