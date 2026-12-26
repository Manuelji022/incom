import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ProjectionSentenceView } from "@/features/compound-calculator/components/projection-sentence-view";
import { mockProjection } from "@/features/compound-calculator/lib/mock-projection";
import { projectionDefaults, type ProjectionFieldErrors, type ProjectionValues } from "@/features/compound-calculator/lib/projection-form";
import { getCurrencyFormatter } from "@/lib/currency";
import { getDictionary } from "@/lib/i18n";

const text = getDictionary("en");
const money = (raw: string) => getCurrencyFormatter("en", "EUR", { maximumFractionDigits: 0 }).format(Number(raw));

function setPointer(coarse: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("coarse") ? coarse : false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

function renderView(options: { values?: Partial<ProjectionValues>; errors?: ProjectionFieldErrors; pendingCount?: number; submitting?: boolean; onDiscard?: () => void } = {}) {
  const onValueChange = vi.fn();
  const values = { ...projectionDefaults, ...options.values };
  render(
    <ProjectionSentenceView
      locale="en"
      text={text.projection}
      values={values}
      errors={options.errors ?? {}}
      onValueChange={onValueChange}
      projection={mockProjection}
      startYear={2026}
      pendingCount={options.pendingCount ?? 0}
      submitting={options.submitting ?? false}
      onRecalculate={vi.fn().mockResolvedValue("success")}
      onDiscard={options.onDiscard ?? vi.fn()}
    />,
  );
  return { onValueChange };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("projection sentence", () => {
  it("makes the result line the page's only visible heading, with the final year", () => {
    setPointer(false);
    renderView();
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toContain("by 2051");
    expect(heading.querySelector("[data-slot=\"result-figure\"]")).toBeTruthy();
  });

  it("marks the result as out of date only while changes are pending", () => {
    setPointer(false);
    renderView();
    expect(screen.getByRole("heading", { level: 1 }).hasAttribute("data-stale")).toBe(false);
    expect(screen.queryByRole("button", { name: "Recalculate" })).toBeNull();
    cleanup();
    renderView({ pendingCount: 2 });
    expect(screen.getByRole("heading", { level: 1 }).hasAttribute("data-stale")).toBe(true);
    expect(screen.getByText("2 changes")).toBeTruthy();
    // The size's font class must not merge away the variant's text colour, which would hide the label.
    expect(screen.getByRole("button", { name: "Recalculate" }).className).toContain("text-on-brand-solid-foreground");
  });

  it("disables and guards Discard while a recalculation is in flight", () => {
    setPointer(false);
    const onDiscard = vi.fn();
    renderView({ pendingCount: 1, submitting: true, onDiscard });
    const discard = screen.getByRole("button", { name: text.projection.pending.discard });
    expect((discard as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(discard);
    expect(onDiscard).not.toHaveBeenCalled();
  });

  it("uses the singular year unit when the projection runs for one year", () => {
    setPointer(false);
    renderView({ values: { duration_years: "1" } });
    expect(document.body.textContent).toContain("for 1 year at");
  });

  it("reads every value from the inputs and marks each one as editable", () => {
    setPointer(false);
    renderView();
    expect(screen.getByRole("button", { name: "Starting amount: 40,000" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Years: 25" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Expected return: 8%" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Yearly fee: 0.05%" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Outlook spread: ±2 pts" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Contribution frequency" })).toBeTruthy();
  });

  it("uses the chosen currency for the sentence, the money values and the summary", () => {
    setPointer(false);
    renderView({ values: { currency: "USD" } });
    expect((screen.getByRole("combobox", { name: "Display currency" }) as HTMLSelectElement).value).toBe("USD");
    expect(screen.getByRole("button", { name: "Regular amount: $1,000" })).toBeTruthy();
    expect(document.body.textContent).toContain("for every $1");
  });

  it("uses the selected currency in the million milestone and shows fractional fee share", () => {
    setPointer(false);
    renderView({ values: { currency: "USD" } });
    expect(screen.getByText("Passes $1m")).toBeTruthy();
    expect(document.body.textContent).toContain("0.4% of the final balance");
  });

  it("steps starting money by useful whole units", () => {
    setPointer(false);
    const { onValueChange } = renderView();
    fireEvent.click(screen.getByRole("button", { name: "Starting amount: 40,000" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Starting amount" })).getByRole("button", { name: "Increase starting amount" }));
    expect(onValueChange).toHaveBeenCalledWith("initial_principal", "41000");
  });

  it("shows the selected outlook's figure and changes it with the picker", () => {
    setPointer(false);
    renderView();
    const group = screen.getByRole("group", { name: text.projection.outlook.label });
    expect(within(group).getByLabelText(/Expected/).hasAttribute("checked") || (within(group).getByLabelText(/Expected/) as HTMLInputElement).checked).toBe(true);
    const figure = () => document.querySelector("[data-slot=\"result-figure\"]")?.textContent;
    expect(figure()).toBe(money(mockProjection.scenarios[1]!.final_summary.nominal_balance));
    fireEvent.click(within(group).getByLabelText(/Cautious/));
    expect(figure()).toBe(money(mockProjection.scenarios[0]!.final_summary.nominal_balance));
  });

  it("opens a stepper beside a fine-pointer value, writes changes back, and returns focus on Escape", () => {
    setPointer(false);
    const { onValueChange } = renderView();
    const token = screen.getByRole("button", { name: "Yearly fee: 0.05%" });
    fireEvent.click(token);
    const card = screen.getByRole("dialog", { name: "Yearly fee" });
    fireEvent.click(within(card).getByRole("button", { name: "Increase yearly fee" }));
    expect(onValueChange).toHaveBeenCalledWith("annual_fee_percent", "0.06");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Yearly fee" })).toBeNull();
    expect(document.activeElement).toBe(token);
  });

  it("on touch, Next moves to the following value in the sentence and Done closes the sheet", () => {
    setPointer(true);
    renderView();
    fireEvent.click(screen.getByRole("button", { name: "Expected return: 8%" }));
    const sheet = screen.getByRole("dialog", { name: "Expected return" });
    fireEvent.click(within(sheet).getByRole("button", { name: "Next" }));
    expect(screen.queryByRole("dialog", { name: "Expected return" })).toBeNull();
    fireEvent.click(within(screen.getByRole("dialog", { name: "Annual contribution increase" })).getByRole("button", { name: "Next" }));
    const next = screen.getByRole("dialog", { name: "Yearly fee" });
    // Done replaces Next on the last value of the page.
    fireEvent.click(within(next).getByRole("button", { name: "Next" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Expected inflation" })).getByRole("button", { name: "Next" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Outlook spread" })).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows a validation message under the value it belongs to", () => {
    setPointer(false);
    renderView({ errors: { annual_fee_percent: "Enter a valid number within the allowed range." } });
    expect(screen.getByRole("alert").textContent).toBe("Enter a valid number within the allowed range.");
    expect(screen.getByRole("button", { name: "Yearly fee: 0.05%" }).getAttribute("aria-describedby")).toContain("error");
  });

  it("lists the milestones and the two moments, and expands to every year on request", () => {
    setPointer(false);
    renderView();
    expect(screen.getByText(text.projection.table.passes)).toBeTruthy();
    const milestones = screen.getAllByRole("listitem");
    expect(milestones.length).toBeLessThan(mockProjection.scenarios[1]!.annual_points.length);
    fireEvent.click(screen.getByRole("button", { name: "Show all 25 years" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(mockProjection.scenarios[1]!.annual_points.length);
    expect(screen.getByRole("button", { name: text.projection.table.showMilestones })).toBeTruthy();
  });

  it("announces the disclaimer and keeps the sentence values in the order they read", async () => {
    setPointer(false);
    renderView();
    expect(screen.getByText(text.projection.illustration)).toBeTruthy();
    const order = screen.getAllByRole("button").map((button) => button.getAttribute("aria-label") ?? button.textContent);
    expect(order.indexOf("Starting amount: 40,000")).toBeLessThan(order.indexOf("Expected return: 8%"));
    expect(order.indexOf("Expected return: 8%")).toBeLessThan(order.indexOf("Yearly fee: 0.05%"));
  });
});

it("opens only one value card across sentences and closes it with Escape", async () => {
  setPointer(false); const user = userEvent.setup(); renderView();
  await user.click(screen.getByRole("button", { name: /^Starting amount:/ }));
  expect(screen.getAllByRole("dialog")).toHaveLength(1);
  await user.click(screen.getByRole("button", { name: /^Outlook spread:/ }));
  expect(screen.getAllByRole("dialog")).toHaveLength(1);
  expect(screen.getByRole("dialog").textContent).toContain("Outlook spread");
  await user.tab(); await user.tab();
  expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true);
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
});
