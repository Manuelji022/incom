// jsdom does not measure element sizes. CapasPanel observes its segment width,
// so provide the observer interface for DOM tests.
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
