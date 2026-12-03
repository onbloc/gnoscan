// jsdom lacks ResizeObserver, which antd 6 components rely on.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
