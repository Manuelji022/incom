import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LanguageSwitcher } from "@/components/language-switcher";
import { mockProjection } from "@/features/compound-calculator/lib/mock-projection";
import { peekProjectionSession, saveProjectionSession } from "@/features/compound-calculator/lib/projection-session";

const push = vi.fn();
let pathname = "/en/portfolio";
vi.mock("next/navigation", () => ({ usePathname: () => pathname, useRouter: () => ({ push }) }));
const handoffText = { pending: "Wait", storage: "Storage" };
const saved = { destination: "en" as const, values: { duration_years: "30" }, projection: mockProjection, sample: false, selectedName: "expected" as const, currency: "EUR" as const, stale: false, sidebarCollapsed: false };

beforeEach(() => { sessionStorage.clear(); pathname = "/en/portfolio"; push.mockClear(); });
afterEach(() => cleanup());

it("copies a validated result from a portfolio switch and focuses the new main after remount", async () => {
  saveProjectionSession(saved);
  const view = render(<><LanguageSwitcher locale="en" label="Language" submitting={false} handoffText={handoffText} onBeforeLanguageChange={() => ({ status: "saved" })} /><main id="main-content" tabIndex={-1} /></>);
  fireEvent.click(screen.getByRole("button", { name: "Español" }));
  expect(push).toHaveBeenCalledWith("/es/portfolio");
  expect(peekProjectionSession("es")?.values.duration_years).toBe("30");
  expect(peekProjectionSession("en")?.values.duration_years).toBe("30");
  view.unmount(); pathname = "/es/portfolio";
  render(<><LanguageSwitcher locale="es" label="Idioma" submitting={false} handoffText={handoffText} onBeforeLanguageChange={() => ({ status: "saved" })} /><main id="main-content" tabIndex={-1} /></>);
  await waitFor(() => expect(document.activeElement).toBe(document.getElementById("main-content")));
});

it("allows calculator handoff to replace an older saved session with its current draft", () => {
  saveProjectionSession(saved);
  render(<LanguageSwitcher locale="en" label="Language" submitting={false} handoffText={handoffText} onBeforeLanguageChange={(destination) => {
    saveProjectionSession({ ...saved, destination, values: { duration_years: "40" } });
    return { status: "saved" };
  }} />);
  fireEvent.click(screen.getByRole("button", { name: "Español" }));
  expect(peekProjectionSession("es")?.values.duration_years).toBe("40");
  expect(peekProjectionSession("en")?.values.duration_years).toBe("30");
});
