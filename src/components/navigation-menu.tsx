"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { BalancePreview, CurvePreview, NavTile, ProjectionPreview } from "@/components/navigation-tile";
import { readNavPreviewData, type NavPreviewData } from "@/components/navigation-preview-data";
import { Button } from "@/components/primitives/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/primitives/dialog";
import { MenuIcon } from "@/components/primitives/menu-icon";
import { resolveCalculatorMode } from "@/features/compound-calculator/lib/calculator-mode";
import { getCurrencyFormatter } from "@/lib/currency";
import { getNavigationText } from "@/lib/navigation-text";
import type { Locale } from "@/lib/locales";
import { fill } from "@/lib/template";

function CalculatorIcon() {
  return (
    <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" />
    </svg>
  );
}

function AllocationIcon() {
  return (
    <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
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
  return `/${locale}?mode=${resolveCalculatorMode(new URLSearchParams(search).get("mode"))}`;
}

export function NavigationMenu({ locale }: { locale: Locale }) {
  const t = getNavigationText(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const [currentHref, setCurrentHref] = useState<string | null>(null);
  const [preview, setPreview] = useState<NavPreviewData | null>(null);
  const [headerBottom, setHeaderBottom] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const navigationRef = useRef<string | null>(null);
  const pointerOpenRef = useRef(false);
  const [pointerOpen, setPointerOpen] = useState(false);
  const menuId = useId();

  // Keep the sheet clear of the header when the viewport changes while the menu is open.
  useEffect(() => {
    if (!menuOpen) return;
    const measure = () => setHeaderBottom(triggerRef.current?.closest("header")?.getBoundingClientRect().bottom ?? 0);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [menuOpen]);

  function handleOpenChange(open: boolean) {
    if (open) {
      navigationRef.current = null;
      setPointerOpen(pointerOpenRef.current);
      pointerOpenRef.current = false;
      setCurrentHref(getCurrentHref(locale));
      setPreview(readNavPreviewData(locale));
      // The sheet slides out from under the header, so its padding has to clear the header's real height.
      setHeaderBottom(triggerRef.current?.closest("header")?.getBoundingClientRect().bottom ?? 0);
    }
    setMenuOpen(open);
  }

  const projection = preview?.projection ?? null;
  const formatBalance = projection
    ? getCurrencyFormatter(locale, projection.currency, { maximumFractionDigits: 0 }).format(projection.finalBalance)
    : null;
  const moves = preview?.balancing.moves ?? 0;

  const groups = [
    {
      key: "calculators",
      title: t.calculators,
      icon: <CalculatorIcon />,
      columns: "sm:grid-cols-2",
      // Tile pairing matches Paper: "Projection / Plan your investment target" opens ?mode=target, and
      // "Compound interest / See how your investment could grow" opens the projection page. The saved-projection
      // preview sits under the target tile by design. Not a bug: no behaviour change, do not swap the hrefs.
      tiles: [
        {
          href: `/${locale}?mode=target`,
          label: t.projection,
          detail: t.projectionDetail,
          preview: projection
            ? <ProjectionPreview text={fill(projection.years === 1 ? t.projectionPreviewOne : t.projectionPreview, { years: projection.years })} value={formatBalance} />
            : <ProjectionPreview text={t.projectionEmpty} value={null} />,
        },
        {
          href: `/${locale}?mode=projection`,
          label: t.compound,
          detail: t.compoundDetail,
          preview: <CurvePreview points={projection?.points ?? null} />,
        },
      ],
    },
    {
      key: "portfolio",
      title: t.portfolio,
      icon: <AllocationIcon />,
      columns: "",
      tiles: [
        {
          href: `/${locale}/portfolio`,
          label: t.balancing,
          detail: t.balancingDetail,
          preview: (
            <BalancePreview
              text={`${preview?.balancing.sample ? `${t.balancingSample}: ` : ""}${!preview?.balancing.available ? t.balancingEmpty : moves > 0 ? fill(preview?.balancing.complete ? (moves === 1 ? t.balancingPreviewOne : t.balancingPreview) : (moves === 1 ? t.balancingMovesOne : t.balancingMoves), { moves }) : preview?.balancing.onTarget ? t.balancedPreview : t.balancingEmpty}`}
              weights={preview?.balancing.weights ?? []}
            />
          ),
        },
      ],
    },
  ];

  return (
    <Dialog open={menuOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button ref={triggerRef} variant="menu" aria-label={t.open}
          onPointerDown={() => { pointerOpenRef.current = true; }}
          onKeyDown={() => { pointerOpenRef.current = false; }}>
          <MenuIcon />
        </Button>
      </DialogTrigger>
      <DialogContent
        variant="sheet"
        aria-describedby={undefined}
        data-pointer-open={pointerOpen ? "true" : undefined}
        style={{ paddingTop: headerBottom } as CSSProperties}
        onCloseAutoFocus={(event) => {
          const destination = navigationRef.current;
          navigationRef.current = null;
          if (!destination || `${window.location.pathname}${window.location.search}` !== destination) return;
          // Radix runs this after the exit animation. Never restore the trigger
          // over a committed route; a pending calculator mode focuses on commit.
          event.preventDefault();
          const requested = new URLSearchParams(window.location.search).get("mode");
          const main = document.getElementById("main-content");
          if (!requested || main?.querySelector(`[data-slot='${requested}-sentence-view']`)) {
            main?.focus({ preventScroll: true });
          }
        }}
        // Focus the first destination rather than the close control, which sits last in the sheet.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          navRef.current?.querySelector<HTMLElement>("a")?.focus();
        }}
        // The trigger doubles as the close button, so its press must toggle the sheet, not dismiss and reopen it.
        onInteractOutside={(event) => {
          if (triggerRef.current?.contains(event.target as Node)) event.preventDefault();
        }}
      >
        <DialogTitle className="sr-only">{t.menu}</DialogTitle>
        <nav ref={navRef} className="grid gap-8 px-5 pt-6 pb-10 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:gap-4 sm:px-11 sm:pt-10">
          {groups.map((group) => (
            <section key={group.key} aria-labelledby={`${menuId}-${group.key}`} className="flex flex-col gap-4">
              <h3 id={`${menuId}-${group.key}`} className="flex items-center gap-2 text-[12px] leading-4 font-medium tracking-[0.08em] text-secondary-foreground uppercase">
                {group.icon}
                {group.title}
              </h3>
              <ul className={`grid flex-1 gap-4 ${group.columns}`}>
                {group.tiles.map((tile) => (
                  <li key={tile.href} className="navigation-tile">
                    <NavTile
                      href={tile.href}
                      label={tile.label}
                      detail={tile.detail}
                      current={tile.href === currentHref}
                      currentLabel={t.current}
                      preview={tile.preview}
                      onNavigate={() => { navigationRef.current = tile.href; setMenuOpen(false); }}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
        {/* The header's trigger is hidden from assistive tech while the sheet is modal, so keep a labelled close in the sheet. */}
        <div className="absolute end-5 top-5 rounded-full text-primary-foreground focus-within:bg-component focus-within:px-4 focus-within:py-2 focus-within:text-sm">
          <DialogClose className="sr-only focus:not-sr-only">
            {t.close}
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
