"use client";

import Link from "next/link";
import { useId, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/primitives/dialog";
import { MenuIcon } from "@/components/primitives/menu-icon";
import { calculatorModeSessionKey, type CalculatorMode } from "@/features/compound-calculator/lib/calculator-mode";
import type { Locale } from "@/lib/locales";

function CalculatorIcon() {
  return (
    <svg aria-hidden="true" className="shrink-0" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" />
    </svg>
  );
}

function AllocationIcon() {
  return (
    <svg aria-hidden="true" className="shrink-0" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3a9 9 0 1 0 9 9h-9Z" />
      <path d="M15 3.5A9 9 0 0 1 20.5 9H15Z" />
    </svg>
  );
}

// Resolve the current destination the same way the pages do: the calculator
// falls back to the mode saved for this tab when the URL doesn't name one.
function getCurrentHref(locale: Locale) {
  const { pathname, search } = window.location;
  if (pathname === `/${locale}/portfolio`) return pathname;
  if (pathname !== `/${locale}`) return null;
  const requestedMode = new URLSearchParams(search).get("mode");
  let mode: CalculatorMode = "projection";
  if (requestedMode === "projection" || requestedMode === "target") mode = requestedMode;
  else {
    try { if (sessionStorage.getItem(calculatorModeSessionKey) === "target") mode = "target"; } catch { /* Default to projection. */ }
  }
  return `/${locale}?mode=${mode}`;
}

export function NavigationMenu({ locale }: { locale: Locale }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentHref, setCurrentHref] = useState<string | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const text = locale === "es"
    ? { menu: "Menú", open: "Abrir menú", close: "Cerrar menú", calculators: "Calculadoras", projection: "Proyección", projectionDetail: "Planifica tu objetivo de inversión", compound: "Interés compuesto", compoundDetail: "Descubre cómo crece tu inversión", portfolio: "Cartera", balancing: "Equilibrio de cartera", balancingDetail: "Revisa y ajusta tu distribución" }
    : { menu: "Menu", open: "Open menu", close: "Close menu", calculators: "Calculators", projection: "Projection", projectionDetail: "Plan your investment target", compound: "Compound interest", compoundDetail: "See how your investment could grow", portfolio: "Portfolio", balancing: "Portfolio balancing", balancingDetail: "Review and rebalance your allocation" };
  const cards = [
    { title: text.calculators, icon: <CalculatorIcon />, links: [
      { label: text.projection, detail: text.projectionDetail, href: `/${locale}?mode=target` },
      { label: text.compound, detail: text.compoundDetail, href: `/${locale}?mode=projection` },
    ] },
    { title: text.portfolio, icon: <AllocationIcon />, links: [
      { label: text.balancing, detail: text.balancingDetail, href: `/${locale}/portfolio` },
    ] },
  ];

  function handleOpenChange(open: boolean) {
    if (open) setCurrentHref(getCurrentHref(locale));
    setMenuOpen(open);
  }

  return (
    <Dialog open={menuOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          ref={triggerRef}
          variant="menu"
          aria-label={text.open}
        >
          <MenuIcon />
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        variant="side"
        ref={(panel) => {
          if (!panel || !triggerRef.current) return;
          const trigger = triggerRef.current.getBoundingClientRect();
          const bounds = panel.getBoundingClientRect();
          // Align the close icon with the trigger while keeping it inside the panel.
          const end = Math.min(bounds.right - trigger.right, bounds.width - trigger.width - 16);
          panel.style.setProperty("--trigger-end", `${Math.max(0, end)}px`);
          panel.style.setProperty("--trigger-top", `${trigger.top - bounds.top}px`);
        }}
      >
        <DialogTitle className="sr-only">{text.menu}</DialogTitle>
        <div className="flex min-h-full flex-col">
          {/* Keep the close button reachable while the cards scroll; the empty
              strip lets clicks through to the cards beneath it. */}
          <div className="pointer-events-none sticky top-0 z-10 flex min-h-16 items-start justify-end pt-(--trigger-top) pe-(--trigger-end) sm:min-h-[72px]">
            <DialogClose asChild>
              <Button variant="menu" aria-label={text.close} className="pointer-events-auto">
                <MenuIcon />
              </Button>
            </DialogClose>
          </div>
          <nav className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
            {cards.map((card, index) => (
              <Card key={card.title} asChild size="menu">
                <section className="navigation-card" aria-labelledby={`${menuId}-card-${index}`} style={{ "--i": index } as CSSProperties}>
                  <div className="mb-8 flex items-start justify-between gap-4">
                    <h3 id={`${menuId}-card-${index}`} className="font-display text-heading-5 font-normal sm:text-heading-4">{card.title}</h3>
                    <span className="mt-1 text-tertiary-foreground">{card.icon}</span>
                  </div>
                  <ul>
                    {card.links.map((link) => {
                      const current = link.href === currentHref;
                      return (
                        <li key={link.href} className="border-t border-current/20">
                          <Link
                            href={link.href}
                            onNavigate={() => setMenuOpen(false)}
                            aria-current={current ? "page" : undefined}
                            className={`group flex min-h-20 items-center justify-between gap-4 rounded-xs py-4 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus ${current ? "" : "hover:underline"}`}
                          >
                            <span>
                              <span className="flex items-center gap-2.5 text-xl leading-tight font-medium tracking-tight sm:text-2xl">
                                {current ? <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-brand-solid" /> : null}
                                {link.label}
                              </span>
                              <span className="mt-2 block text-sm leading-relaxed">{link.detail}</span>
                            </span>
                            <svg aria-hidden="true" className={`shrink-0 transition-[translate] duration-200 ease-out motion-reduce:transition-none ${current ? "text-brand-foreground" : "group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-focus-visible:translate-x-0.5 group-focus-visible:-translate-y-0.5"}`} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={current ? 2 : 1.5}>
                              <path d="M5 19 19 5M5 5h14v14" />
                            </svg>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </Card>
            ))}
          </nav>
        </div>
      </DialogContent>
    </Dialog>
  );
}
