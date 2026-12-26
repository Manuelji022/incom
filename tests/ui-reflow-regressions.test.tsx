import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EditableSentence, EditableSentenceValue } from "@/components/primitives/editable-sentence";
import { OutlookPanel } from "@/components/primitives/outlook-panel";
import { OutlookOption, OutlookPicker } from "@/components/primitives/outlook-picker";
import { Stepper } from "@/components/primitives/stepper";
import { TableCellInput } from "@/components/primitives/table";

const messages = { done: "Done", next: "Next", decrease: "Decrease {label}", increase: "Increase {label}" };
const longError = "Este importe no es válido y necesita una comprobación adicional para continuar sin perder ningún dato.";
const exactAmount = "100000.001234567890123456";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function setPointer(coarse = false) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("coarse") ? coarse : false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

describe("responsive sentence and panel regressions", () => {
  it.each(["en", "es"] as const)("keeps a long %s error in the value flow and associated with the control", (locale) => {
    const error = locale === "es" ? longError : "This amount is invalid and needs an additional check before you can continue without losing any data.";
    setPointer();
    render(
      <EditableSentence tone="expected" variant="hero" messages={messages}>
        <span>Start with </span>
        <EditableSentenceValue label="Starting amount" value="50000" onValueChange={() => {}} error={error} />
        <span> and continue.</span>
      </EditableSentence>,
    );
    const value = screen.getByRole("button", { name: `Starting amount: ${locale === "es" ? "50000" : "50000"}` });
    const alert = screen.getByRole("alert");
    expect(value.getAttribute("aria-describedby")).toBe(alert.id);
    expect(alert.textContent).toBe(error);
    expect(alert.parentElement).toBe(value.parentElement);
    expect(alert.className).toContain("whitespace-normal");
    expect(alert.className).toContain("max-w-full");
  });

  it("preserves every digit in an exceptionally long editable value while allowing internal wrapping", () => {
    setPointer();
    render(
      <EditableSentence tone="expected" variant="hero" messages={messages}>
        <span>Target </span>
        <EditableSentenceValue label="Target amount" value={exactAmount} onValueChange={() => {}} />
      </EditableSentence>,
    );
    const value = screen.getByRole("button", { name: `Target amount: ${exactAmount}` });
    expect(value.textContent).toBe(exactAmount);
    expect(value.className).toContain("overflow-wrap:anywhere");
    expect(value.parentElement?.className).toContain("max-w-full");
  });

  it("keeps wide touch table inputs at 44px without enlarging fine-pointer inputs", () => {
    render(<TableCellInput aria-label="Current value" value="120" readOnly />);
    const input = screen.getByRole("textbox", { name: "Current value" });
    expect(input.className).toContain("h-9");
    expect(input.className).toContain("pointer-coarse:h-11");
  });

  it("gates press scaling itself behind the no-preference motion query", () => {
    const { container } = render(
      <>
        <OutlookPicker label="Outlook" value="expected" onValueChange={() => {}}>
          <OutlookOption value="expected">Expected</OutlookOption>
        </OutlookPicker>
        <Stepper value="5" onValueChange={() => {}} decrementLabel="Decrease" incrementLabel="Increase" />
      </>,
    );
    const scaled = [...container.querySelectorAll<HTMLElement>("span,button")].filter((element) => element.className.includes("scale-[0.97]"));
    expect(scaled).toHaveLength(3);
    expect(scaled.every((element) => element.className.includes("motion-safe:active:scale-[0.97]"))).toBe(true);
  });

  it("uses the phone card radius and the desktop panel radius as responsive utilities", () => {
    render(<OutlookPanel tone="expected">Projection</OutlookPanel>);
    const panel = document.querySelector<HTMLElement>("[data-slot='outlook-panel']");
    expect(panel?.className).toContain("rounded-card");
    expect(panel?.className).toContain("sm:rounded-panel");
    expect(panel?.className).not.toMatch(/(?:^|\\s)rounded-panel(?:\\s|$)/);
  });
});
