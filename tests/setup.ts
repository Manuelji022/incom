// jsdom does not measure element sizes. Radix sliders and radio groups observe
// their native controls, so provide the observer interface for DOM tests.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// jsdom has no layout, so it ships no IntersectionObserver. This one never reports a change.
if (typeof window !== "undefined") {
  window.IntersectionObserver ??= class {
    readonly root = null;
    readonly rootMargin = "";
    readonly scrollMargin = "";
    readonly thresholds = [];
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
  };
}
