// jsdom does not measure element sizes. Radix sliders and radio groups observe
// their native controls, so provide the observer interface for DOM tests.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
