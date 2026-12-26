import { flushSync } from "react-dom";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ProjectionScenarioView } from "@/features/compound-calculator/components/projection-scenario-view";
import { getDictionary } from "@/lib/i18n";
import { getTargetText } from "@/features/compound-calculator/lib/target-i18n";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));
vi.mock("@/components/header", () => ({ Header: () => null }));
vi.mock("@/features/compound-calculator/hooks/use-projection-controller", async () => {
  const { mockProjection } = await import("@/features/compound-calculator/lib/mock-projection");
  const { projectionDefaults } = await import("@/features/compound-calculator/lib/projection-form");
  return { useProjectionController: () => ({ values: projectionDefaults, updateValue: vi.fn(), errors: {}, projection: mockProjection, sample: false, submitting: false, error: false, status: "", saveBeforeLocaleChange: () => ({ status: "saved" }) }) };
});

beforeEach(() => { sessionStorage.clear(); window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }); });
afterEach(cleanup);

it.each(["en", "es"] as const)("keeps the popstate listener through a Next-like synchronous route commit (%s)", async (locale) => {
  history.replaceState(null, "", `/${locale}`);
  const element = <ProjectionScenarioView locale={locale} startYear={2026} dictionary={getDictionary(locale)} targetText={getTargetText(locale)} />;
  let rerender = () => {};
  // Next's listener runs first and commits the new search params during dispatch.
  const router = () => flushSync(() => rerender());
  window.addEventListener("popstate", router);
  try {
  const view = render(element);
  rerender = () => view.rerender(<ProjectionScenarioView locale={locale} startYear={2026} dictionary={getDictionary(locale)} targetText={getTargetText(locale)} />);
  history.pushState(null, "", `/${locale}?mode=target`);
  flushSync(rerender);
  await waitFor(() => expect(document.querySelector("main#main-content [data-slot='target-sentence-view']")).toBeTruthy());
  history.replaceState(null, "", `/${locale}`);
  window.dispatchEvent(new PopStateEvent("popstate"));
  await waitFor(() => expect(document.querySelector("main#main-content [data-slot='projection-sentence-view']")).toBeTruthy());
  expect(sessionStorage.getItem("incom:calculator-mode:v1")).toBe("projection");
  history.replaceState(null, "", `/${locale}?mode=target`);
  window.dispatchEvent(new PopStateEvent("popstate"));
  await waitFor(() => expect(document.querySelector("main#main-content [data-slot='target-sentence-view']")).toBeTruthy());
  expect(sessionStorage.getItem("incom:calculator-mode:v1")).toBe("target");
  } finally { window.removeEventListener("popstate", router); }
});

it("uses the saved mode on an ordinary plain visit", async () => {
  history.replaceState(null, "", "/en");
  sessionStorage.setItem("incom:calculator-mode:v1", "target");
  render(<ProjectionScenarioView locale="en" startYear={2026} dictionary={getDictionary("en")} targetText={getTargetText("en")} />);
  await waitFor(() => expect(document.querySelector("main#main-content [data-slot='target-sentence-view']")).toBeTruthy());
});
