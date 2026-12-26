import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes } from "react";
import { Header } from "@/components/header";
import { mockProjection } from "@/features/compound-calculator/lib/mock-projection";
import { PORTFOLIO_STORAGE_KEY } from "@/features/portfolio-rebalancing/lib/portfolio";

vi.mock("@/components/language-switcher", () => ({ LanguageSwitcher: () => <button>Language</button> }));
vi.mock("@/components/theme-toggle", () => ({ ThemeToggle: () => <button>Theme</button> }));
vi.mock("next/link", () => ({
  default: ({ onNavigate, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { onNavigate?: () => void }) => (
    <a {...props} onClick={(event) => { event.preventDefault(); onNavigate?.(); }} />
  ),
}));

const props = {
  locale: "en" as const,
  languageLabel: "Language",
  themeLabel: "Theme",
  onBeforeLanguageChange: () => ({ status: "saved" as const }),
  submitting: false,
  languageHandoffText: { pending: "Wait", storage: "Try again" },
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("header navigation", () => {
  it("opens two navigation cards with locale-aware links and locks background scrolling", async () => {
    const user = userEvent.setup();
    render(<Header {...props} />);
    const trigger = screen.getByRole("button", { name: "Open menu" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(trigger);
    const dialog = screen.getByRole("dialog");
    expect(trigger.getAttribute("aria-controls")).toBe(dialog.id);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.body.hasAttribute("data-scroll-locked")).toBe(true);
    const calculators = within(dialog).getByRole("region", { name: "Calculators" });
    expect(within(calculators).getAllByRole("link")).toHaveLength(2);
    expect(within(calculators).getByRole("link", { name: /Projection/ }).getAttribute("href")).toBe("/en?mode=target");
    expect(within(calculators).getByRole("link", { name: /Compound interest/ }).getAttribute("href")).toBe("/en?mode=projection");
    const portfolio = within(dialog).getByRole("region", { name: "Portfolio" });
    expect(within(portfolio).getAllByRole("link")).toHaveLength(1);
    expect(within(portfolio).getByRole("link", { name: /Portfolio balancing/ }).getAttribute("href")).toBe("/en/portfolio");
    await user.click(screen.getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.body.hasAttribute("data-scroll-locked")).toBe(false);
  });

  it("closes after navigation", async () => {
    const user = userEvent.setup();
    render(<Header {...props} />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.click(screen.getByRole("link", { name: /Compound interest/ }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.hasAttribute("data-scroll-locked")).toBe(false);
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    render(<Header {...props} />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.keyboard("{Escape}");
    const trigger = screen.getByRole("button", { name: "Open menu" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);
    expect(document.body.hasAttribute("data-scroll-locked")).toBe(false);
  });

  it("translates the menu and keeps Spanish destinations", async () => {
    const user = userEvent.setup();
    render(<Header {...props} locale="es" />);
    await user.click(screen.getByRole("button", { name: "Abrir menú" }));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Proyección/ }).getAttribute("href")).toBe("/es?mode=target");
    expect(screen.getByRole("link", { name: /Interés compuesto/ }).getAttribute("href")).toBe("/es?mode=projection");
    expect(screen.getByRole("link", { name: /Equilibrio de cartera/ }).getAttribute("href")).toBe("/es/portfolio");
  });

  it("marks the page the user is on with aria-current and the Estás aquí badge", async () => {
    const user = userEvent.setup();
    window.history.pushState({}, "", "/es/portfolio");
    render(<Header {...props} locale="es" />);
    await user.click(screen.getByRole("button", { name: "Abrir menú" }));
    const current = screen.getByRole("link", { name: /Equilibrio de cartera/ });
    expect(current.getAttribute("aria-current")).toBe("page");
    expect(within(current).getByText("Estás aquí")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Proyección/ }).getAttribute("aria-current")).toBeNull();
    window.history.pushState({}, "", "/");
  });

  it("previews the last projection run in this tab and the portfolio balance", async () => {
    const user = userEvent.setup();
    window.sessionStorage.setItem("incom:projection-session:v1", JSON.stringify({
      destination: "en",
      values: {},
      projection: mockProjection,
      sample: false,
      selectedName: "expected",
      currency: "EUR",
      stale: false,
      sidebarCollapsed: false,
    }));
    render(<Header {...props} />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const projection = screen.getByRole("link", { name: /Projection/ });
    expect(within(projection).getByText(`In ${mockProjection.resolved_inputs.duration_years} years you could have`)).toBeTruthy();
    expect(projection.textContent).toContain("€");
    const balancing = screen.getByRole("link", { name: /Portfolio balancing/ });
    expect(balancing.textContent).toMatch(/transfers to get back on target|Already on target/);
    window.sessionStorage.clear();
  });

  it("falls back to an invitation when no projection has run yet", async () => {
    const user = userEvent.setup();
    window.sessionStorage.clear();
    window.localStorage.removeItem(PORTFOLIO_STORAGE_KEY);
    render(<Header {...props} />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("link", { name: /Projection/ }).textContent).toContain("Run a projection to preview it here");
  });
});

it("labels sample portfolio and hides sample projection from menu", async () => {
  localStorage.clear(); sessionStorage.clear();
  sessionStorage.setItem("incom:projection-session:v1", JSON.stringify({ destination: "en", values: {}, projection: mockProjection, sample: true, selectedName: "expected", currency: "EUR", stale: false, sidebarCollapsed: false }));
  const user = userEvent.setup(); render(<Header {...props} />);
  await user.click(screen.getByRole("button", { name: "Open menu" }));
  expect(screen.getByRole("link", { name: /Projection/ }).textContent).toContain("Run a projection");
  expect(screen.getByRole("link", { name: /Portfolio balancing/ }).textContent).toContain("Example");
});

it("counts actual transfers rather than off-target funds and handles empty data", async () => {
  sessionStorage.clear(); localStorage.clear();
  localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify({ version: 2, mode: "custom", funds: [
    { id: "a", code: "A", name: "A", investedCents: 0, currentCents: 4000, targetBps: 2500 },
    { id: "b", code: "B", name: "B", investedCents: 0, currentCents: 3000, targetBps: 2500 },
    { id: "c", code: "C", name: "C", investedCents: 0, currentCents: 2000, targetBps: 2500 },
    { id: "d", code: "D", name: "D", investedCents: 0, currentCents: 1000, targetBps: 2500 },
  ] }));
  const user = userEvent.setup(); const view = render(<Header {...props} />);
  await user.click(screen.getByRole("button", { name: "Open menu" }));
  expect(screen.getByRole("link", { name: /Portfolio balancing/ }).textContent).toContain("2 transfers to get back on target");
  view.unmount();
  localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify({ version: 2, mode: "custom", funds: [] }));
  render(<Header {...props} />); await user.click(screen.getByRole("button", { name: "Open menu" }));
  expect(screen.getByRole("link", { name: /Portfolio balancing/ }).textContent).toContain("Add values and targets");
});
