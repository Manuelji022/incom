"use client";

import { useEffect, useState } from "react";

const EXIT_DURATION_MS = 200;

export function usePresence(visible: boolean) {
  const [rendered, setRendered] = useState(visible);
  const [present, setPresent] = useState(visible);

  useEffect(() => {
    if (visible) {
      let presentFrame: number | undefined;
      const renderFrame = window.requestAnimationFrame(() => {
        setRendered(true);
        presentFrame = window.requestAnimationFrame(() => setPresent(true));
      });
      return () => {
        window.cancelAnimationFrame(renderFrame);
        if (presentFrame !== undefined) window.cancelAnimationFrame(presentFrame);
      };
    }

    const exitFrame = window.requestAnimationFrame(() => setPresent(false));
    const timeout = window.setTimeout(() => setRendered(false), EXIT_DURATION_MS);
    return () => {
      window.cancelAnimationFrame(exitFrame);
      window.clearTimeout(timeout);
    };
  }, [visible]);

  return { rendered, present };
}
