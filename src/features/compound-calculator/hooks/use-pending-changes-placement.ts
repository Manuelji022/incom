"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

export type PendingChangesPlacement = "inline" | "floating";

// Paper's desktop width. Below it the Spanish assumptions need the whole row, so the actions would wrap them and move the page.
// The row's own layout in projection-sentence-view.tsx switches at the same width.
const WIDE_QUERY = "(min-width: 90rem)";
/** Height of the sticky page header, which covers the top of the viewport. */
const HEADER_HEIGHT = 72;

function subscribeWide(callback: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

/** The actions sit in `row` while it is on screen with room for them; otherwise they float at the bottom of the screen. */
export function usePendingChangesPlacement(row: RefObject<HTMLElement | null>): PendingChangesPlacement {
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE_QUERY).matches, () => false);
  const [rowVisible, setRowVisible] = useState(true);

  useEffect(() => {
    if (!wide || !row.current) return;
    const observer = new IntersectionObserver(
      (entries) => setRowVisible(entries.at(-1)?.isIntersecting ?? true),
      { rootMargin: `-${HEADER_HEIGHT}px 0px 0px 0px`, threshold: 1 },
    );
    observer.observe(row.current);
    return () => observer.disconnect();
  }, [wide, row]);

  return wide && rowVisible ? "inline" : "floating";
}
