"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Whether a CSS media query matches. The server render assumes it does not. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback((callback: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener("change", callback);
    return () => list.removeEventListener("change", callback);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}
