// Same BigNumber setup as src/pages/_app.tsx.
require("bignumber.js").config({ STRICT: false });

// jsdom lacks ResizeObserver, which antd 6 components rely on.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
