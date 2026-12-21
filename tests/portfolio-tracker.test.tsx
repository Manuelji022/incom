import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PortfolioTracker } from "@/features/portfolio-rebalancing/components/portfolio-tracker";
import { getDictionary } from "@/lib/i18n";
import { PORTFOLIO_STORAGE_KEY } from "@/features/portfolio-rebalancing/lib/portfolio";

vi.mock("@/components/header", () => ({ Header: () => <header>INCOM</header> }));
vi.mock("@/components/footer", () => ({ Footer: () => <footer>Footer</footer> }));

const renderTracker = () => render(<PortfolioTracker locale="en" copy={getDictionary("en").portfolio} languageLabel="Language" themeLabel="Theme" footerLabel="Designed by" />);

async function addFund(user: ReturnType<typeof userEvent.setup>, { code = "OWN-FUND", name = "My Fund", target = "100" } = {}) {
  await user.click(screen.getByRole("button", { name: "Add fund" }));
  if (code) await user.type(screen.getAllByRole("textbox", { name: "Fund code (optional)" })[0]!, code);
  await user.type(screen.getAllByRole("textbox", { name: "Fund name" })[0]!, name);
  await user.type(screen.getAllByRole("textbox", { name: "Invested (€)" })[0]!, "100");
  await user.type(screen.getAllByRole("textbox", { name: "Current (€)" })[0]!, "120");
  await user.type(screen.getAllByRole("textbox", { name: "Target (%)" })[0]!, target);
  await user.click(screen.getAllByRole("button", { name: "Add fund" }).at(-1)!);
}

beforeEach(() => {
  cleanup();
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("portfolio tracker interactions", () => {
  it("shows the layers comparison and no visibility toggle for it", async () => {
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    expect(screen.queryByRole("button", { name: "Show allocation" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Hide allocation" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Layers" })).toBeTruthy();
    expect(screen.getAllByText("Northstar Global Equity").length).toBeGreaterThan(0);
  });

  it("preserves long fund names in the weight meter and mirrors target markers", async () => {
    const name = "International sustainability and emerging markets investment fund";
    localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify({
      version: 2, mode: "custom", funds: [{ id: "long-name", code: "LONG", name, investedCents: 10000, currentCents: 12000, targetBps: 4000 }],
    }));
    renderTracker();
    const meter = await screen.findByRole("img", { name: `${name}: 100.0%, 40%` });
    expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    const marker = meter.lastElementChild as HTMLElement;
    expect(marker.style.insetInlineStart).toContain("40%");
  });

  it("shows three sample funds, replaces them on the first add, edits and deletes", async () => {
    const user = userEvent.setup();
    renderTracker();
    expect(await screen.findByText(/adding your first fund replaces these three examples/i)).toBeTruthy();
    expect(screen.getByRole("row", { name: /MOCK-GLOBAL/ })).toBeTruthy();
    expect(screen.getByRole("row", { name: /MOCK-BONDS/ })).toBeTruthy();
    expect(screen.getByRole("row", { name: /MOCK-EM/ })).toBeTruthy();
    await waitFor(() => expect(JSON.parse(localStorage.getItem(PORTFOLIO_STORAGE_KEY) ?? "{}")).toMatchObject({ version: 2, mode: "sample", funds: expect.arrayContaining([expect.objectContaining({ code: "MOCK-GLOBAL" }), expect.objectContaining({ code: "MOCK-BONDS" }), expect.objectContaining({ code: "MOCK-EM" })]) }));
    await addFund(user, { code: "ALPHA", name: "Alpha Fund" });
    expect(((await screen.findAllByRole("textbox", { name: "Code, ALPHA" }))[0] as HTMLInputElement).value).toBe("ALPHA");
    expect(screen.queryByRole("row", { name: /MOCK-GLOBAL/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Add fund" }));
    await user.type(screen.getAllByRole("textbox", { name: "Fund code (optional)" })[0]!, "BETA");
    await user.type(screen.getAllByRole("textbox", { name: "Fund name" })[0]!, "Beta Fund");
    await user.type(screen.getAllByRole("textbox", { name: "Invested (€)" })[0]!, "0");
    await user.type(screen.getAllByRole("textbox", { name: "Current (€)" })[0]!, "0");
    await user.type(screen.getAllByRole("textbox", { name: "Target (%)" })[0]!, "0");
    await user.click(screen.getAllByRole("button", { name: "Add fund" }).at(-1)!);
    expect(screen.getByRole("row", { name: /Alpha Fund/ })).toBeTruthy();
    await user.click(screen.getAllByRole("button", { name: "Delete ALPHA" })[0]!);
    expect(screen.getByRole("alertdialog", { name: "Delete this fund?" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getAllByRole("textbox", { name: "Code, ALPHA" })[0]!).toBeTruthy();
    await user.click(screen.getAllByRole("button", { name: "Delete ALPHA" })[0]!);
    await user.click(screen.getByRole("button", { name: "Delete", exact: true }));
    expect(screen.queryByRole("textbox", { name: "Code, ALPHA" })).toBeNull();
    expect(screen.getByRole("button", { name: "Undo delete" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Undo delete" }));
    expect(screen.getAllByRole("textbox", { name: "Code, ALPHA" })[0]!).toBeTruthy();
  });

  it("adds and persists a fund without a code", async () => {
    const user = userEvent.setup();
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    await addFund(user, { code: "", name: "Uncoded Fund" });
    expect(screen.getAllByRole("textbox", { name: "Fund, Uncoded Fund" })[0]!).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: /^Code,/ })).toBeNull();
    await waitFor(() => expect(JSON.parse(localStorage.getItem(PORTFOLIO_STORAGE_KEY) ?? "{}").funds[0].code).toBe(""));
    await addFund(user, { code: "BETA", name: "Beta Fund" });
    expect(screen.getAllByRole("textbox", { name: /^Code,/ })).toHaveLength(4);
  });

  it("keeps the fund name as the first row header", async () => {
    renderTracker();
    const row = await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    const rowHeader = row.firstElementChild as HTMLElement;
    expect(rowHeader.tagName).toBe("TH");
    expect(rowHeader.getAttribute("scope")).toBe("row");
    expect(rowHeader.textContent).toContain("Northstar Global Equity");
  });

  it("loads committed values on mount and persists edits without resetting stored data", async () => {
    const user = userEvent.setup();
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    await addFund(user);
    await waitFor(() => expect(JSON.parse(localStorage.getItem(PORTFOLIO_STORAGE_KEY) ?? "{}")).toMatchObject({ mode: "custom", funds: [{ code: "OWN-FUND" }] }));
    const first = screen.getAllByRole("textbox", { name: "Target weight (%), OWN-FUND" })[0]!;
    await user.clear(first);
    await user.type(first, "60.00");
    await user.tab();
    await waitFor(() => expect(JSON.parse(localStorage.getItem(PORTFOLIO_STORAGE_KEY) ?? "{}").funds[0].targetBps).toBe(6000));
    const invested = screen.getAllByRole("textbox", { name: "Invested capital, OWN-FUND" })[0]!;
    await user.clear(invested);
    await user.type(invested, "8500.00");
    await user.tab();
    await waitFor(() => expect(JSON.parse(localStorage.getItem(PORTFOLIO_STORAGE_KEY) ?? "{}").funds[0].investedCents).toBe(850_000));
    cleanup();
    renderTracker();
    expect(((await screen.findAllByRole("textbox", { name: "Target weight (%), OWN-FUND" }))[0] as HTMLInputElement).value).toBe("60.00");
    expect(((await screen.findAllByRole("textbox", { name: "Invested capital, OWN-FUND" }))[0] as HTMLInputElement).value).toBe("8500.00");
    expect(screen.getByText(/40\.00 pp below/)).toBeTruthy();
  });

  it("retains invalid draft text and announces validation without committing it", async () => {
    const user = userEvent.setup();
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    await addFund(user);
    const input = screen.getAllByRole("textbox", { name: "Invested capital, OWN-FUND" })[0]!;
    await user.clear(input);
    await user.type(input, "12.345");
    await user.tab();
    expect((await screen.findAllByText(/up to two decimal places/)).length).toBeGreaterThan(0);
    expect((input as HTMLInputElement).value).toBe("12.345");
    expect(JSON.parse(localStorage.getItem(PORTFOLIO_STORAGE_KEY) ?? "{}").funds[0].investedCents).toBe(10_000);
    await user.click(input);
    await user.keyboard("{Escape}");
    expect((input as HTMLInputElement).value).toBe("100.00");
  });

  it("validates each add field, describes only failures, and focuses the first invalid field", async () => {
    const user = userEvent.setup();
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    await user.click(screen.getByRole("button", { name: "Add fund" }));
    await user.type(screen.getAllByRole("textbox", { name: "Fund name" })[0]!, "My fund");
    await user.type(screen.getAllByRole("textbox", { name: "Invested (€)" })[0]!, "100");
    await user.type(screen.getAllByRole("textbox", { name: "Current (€)" })[0]!, "100");
    await user.click(screen.getAllByRole("button", { name: "Add fund" }).at(-1)!);
    const code = screen.getAllByRole("textbox", { name: "Fund code (optional)" })[0]!;
    const target = screen.getAllByRole("textbox", { name: "Target (%)" })[0]!;
    expect(document.activeElement).toBe(target);
    expect(code.getAttribute("aria-invalid")).toBeNull();
    expect(code.getAttribute("aria-describedby")).toBeNull();
    expect(target.getAttribute("aria-invalid")).toBe("true");
    expect(target.getAttribute("aria-describedby")).toBe("add-target-error");
    expect(screen.getByText("Enter a target from 0% to 100%, with up to two decimal places.")).toBeTruthy();
    expect(screen.getAllByRole("textbox", { name: "Fund name" })[0]!.getAttribute("aria-invalid")).toBeNull();
    expect(screen.getAllByRole("textbox", { name: "Invested (€)" })[0]!.getAttribute("aria-invalid")).toBeNull();
    await user.type(code, "ALPHA");
    await user.type(target, "100");
    expect(target.getAttribute("aria-invalid")).toBeNull();
    expect(screen.queryByText("Enter a target from 0% to 100%, with up to two decimal places.")).toBeNull();
  });

  it("exposes calculation help on the deviation column header", async () => {
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    const deviation = screen.getByRole("columnheader", { name: "Deviation" });
    expect(deviation.getAttribute("title")).toContain("Positive pp means this position needs more weight");
  });

  it("updates current values through the bottom sheet and turns the sample into a custom portfolio", async () => {
    const user = userEvent.setup();
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    await user.click(screen.getByRole("button", { name: "Update values" }));
    const dialog = await screen.findByRole("dialog", { name: "Northstar Global Equity · 1 of 3" });
    const value = within(dialog).getByRole("textbox", { name: "Value today" });
    await user.clear(value);
    await user.type(value, "15300");
    await user.click(within(dialog).getByRole("button", { name: "Next" }));
    expect(await screen.findByRole("dialog", { name: "Harbor Bond Index · 2 of 3" })).toBeTruthy();
    await waitFor(() => expect(JSON.parse(localStorage.getItem(PORTFOLIO_STORAGE_KEY) ?? "{}")).toMatchObject({
      mode: "custom",
      funds: expect.arrayContaining([expect.objectContaining({ code: "MOCK-GLOBAL", currentCents: 1_530_000 })]),
    }));
  });

  it("rejects an invalid current value in the sheet without committing it", async () => {
    const user = userEvent.setup();
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    await user.click(screen.getByRole("button", { name: "Update values" }));
    const dialog = await screen.findByRole("dialog", { name: "Northstar Global Equity · 1 of 3" });
    const value = within(dialog).getByRole("textbox", { name: "Value today" });
    await user.clear(value);
    await user.type(value, "12.345");
    await user.click(within(dialog).getByRole("button", { name: "Next" }));
    expect(await within(dialog).findByText(/up to two decimal places/)).toBeTruthy();
    expect(screen.getByRole("dialog", { name: "Northstar Global Equity · 1 of 3" })).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(PORTFOLIO_STORAGE_KEY) ?? "{}")).toMatchObject({ mode: "sample", funds: expect.arrayContaining([expect.objectContaining({ code: "MOCK-GLOBAL", currentCents: 1_480_000 })]) });
  });

  it("keeps edit and delete reachable from the mobile deck cards as well as the table", async () => {
    const user = userEvent.setup();
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    await addFund(user, { code: "OWN-FUND", name: "My Fund" });
    expect(screen.getAllByRole("textbox", { name: "Invested capital, OWN-FUND" })).toHaveLength(2);
    expect(screen.getAllByRole("textbox", { name: "Fund, OWN-FUND" })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Delete OWN-FUND" })).toHaveLength(2);
  });

  it("gives the table and the deck separate DOM ids for field errors, and every deck card has a name", async () => {
    const user = userEvent.setup();
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    await addFund(user, { code: "OWN-FUND", name: "My Fund" });
    const [tableName] = screen.getAllByRole("textbox", { name: "Fund, OWN-FUND" });
    await user.clear(tableName!);
    await user.tab();
    expect(screen.getAllByText(getDictionary("en").portfolio.nameRequired)).toHaveLength(2);
    const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const article of document.querySelectorAll("article")) {
      expect(document.getElementById(article.getAttribute("aria-labelledby")!)).not.toBeNull();
    }
  });

  it("sorts the funds table by a column, sets aria-sort, and returns to table order", async () => {
    const user = userEvent.setup();
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    const table = screen.getByRole("region", { name: "Portfolio table" });
    const firstCode = () => within(table).getAllByRole("row")[1]!.textContent;
    const invested = within(table).getByRole("button", { name: /Invested/ });
    const header = invested.closest("th")!;
    expect(header.getAttribute("aria-sort")).toBe("none");
    await user.click(invested);
    expect(header.getAttribute("aria-sort")).toBe("ascending");
    expect(firstCode()).toContain("MOCK-EM");
    await user.click(invested);
    expect(header.getAttribute("aria-sort")).toBe("descending");
    expect(firstCode()).toContain("MOCK-GLOBAL");
    await user.click(invested);
    expect(header.getAttribute("aria-sort")).toBe("none");
    expect(firstCode()).toContain("MOCK-GLOBAL");
  });

  it("restores focus to the add trigger after cancel and successful add", async () => {
    const user = userEvent.setup();
    renderTracker();
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    const trigger = screen.getByRole("button", { name: "Add fund" });
    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(document.activeElement).toBe(trigger));
    await addFund(user);
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("offers a current in-memory backup when persistence fails", async () => {
    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (key, value) {
      if (key === PORTFOLIO_STORAGE_KEY) throw new DOMException("Unavailable", "QuotaExceededError");
      return originalSetItem.call(this, key, value);
    });
    const createObjectURL = vi.fn(() => "blob:portfolio-backup");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { ...URL, createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const user = userEvent.setup();
    renderTracker();
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Browser storage is unavailable"));
    expect(screen.queryByText("Your data is saved only in this browser.")).toBeNull();
    await addFund(user, { code: "LATEST" });
    await user.click(screen.getByRole("button", { name: "Download backup" }));
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    const backup = JSON.parse(await blob.text());
    expect(backup).toMatchObject({ version: 2, mode: "custom", funds: [expect.objectContaining({ code: "LATEST" })] });
    expect(click).toHaveBeenCalled();
    await waitFor(() => expect(revokeObjectURL).toHaveBeenCalledWith("blob:portfolio-backup"));
  });

  it("localizes field errors in Spanish", async () => {
    const user = userEvent.setup();
    render(<PortfolioTracker locale="es" copy={getDictionary("es").portfolio} languageLabel="Idioma" themeLabel="Tema" footerLabel="Diseñado por" />);
    await screen.findByRole("row", { name: /MOCK-GLOBAL/ });
    await user.click(screen.getByRole("button", { name: "Añadir fondo" }));
    await user.click(screen.getAllByRole("button", { name: "Añadir fondo" }).at(-1)!);
    expect(screen.queryByText("Introduce un código único.")).toBeNull();
    expect(screen.getByText("Introduce un objetivo entre 0 % y 100 %, con hasta dos decimales.")).toBeTruthy();
    expect(screen.getAllByRole("textbox", { name: "Código del fondo (opcional)" })[0]!.getAttribute("aria-invalid")).toBeNull();
  });

  it("ignores malformed storage instead of crashing", async () => {
    localStorage.setItem(PORTFOLIO_STORAGE_KEY, "{bad json");
    renderTracker();
    expect(await screen.findByText(/adding your first fund replaces these three examples/i)).toBeTruthy();
    expect(screen.getAllByRole("row", { name: /MOCK-/ })).toHaveLength(3);
  });
});
