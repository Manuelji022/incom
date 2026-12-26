import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { NavigationMenu } from "@/components/navigation-menu";

vi.mock("next/link", () => ({ default: ({ href, onNavigate, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; onNavigate?: () => void; children: ReactNode }) => <a {...props} href={href} onClick={(event) => { if (event.ctrlKey || event.metaKey) return; event.preventDefault(); onNavigate?.(); history.pushState(null, "", href); }}>{children}</a> }));

beforeEach(() => { sessionStorage.clear(); history.replaceState(null, "", "/en"); });
afterEach(cleanup);

it("keeps focus at the committed destination after the menu unmounts", async () => {
  render(<><NavigationMenu locale="en" /><main id="main-content" tabIndex={-1}><div data-slot="target-sentence-view" /></main></>);
  fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
  fireEvent.click(screen.getByRole("link", { name: /Plan your investment target/ }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(document.activeElement).toBe(document.getElementById("main-content"));
});

it("restores focus on Escape and after reopening", async () => {
  render(<><NavigationMenu locale="en" /><main id="main-content" tabIndex={-1} /></>);
  const trigger = screen.getByRole("button", { name: "Open menu" });
  fireEvent.click(trigger);
  fireEvent.keyDown(document, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() => expect(document.activeElement).toBe(trigger));
  fireEvent.click(trigger);
  expect(screen.getByRole("dialog")).toBeTruthy();
  fireEvent.keyDown(document, { key: "Escape" });
  await waitFor(() => expect(document.activeElement).toBe(trigger));
});
