/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";

import { useHashTab } from "./use-hash-tab";

const mockListeners = new Map<string, Set<() => void>>();
const mockEvents = {
  on: (event: string, listener: () => void) => {
    if (!mockListeners.has(event)) mockListeners.set(event, new Set());
    mockListeners.get(event)!.add(listener);
  },
  off: (event: string, listener: () => void) => mockListeners.get(event)?.delete(listener),
};
jest.mock("next/router", () => ({ useRouter: () => ({ events: mockEvents }) }));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const TABS = ["proposals", "members"] as const;

let container: HTMLDivElement;
let root: Root;

const Probe = () => {
  const [tab, select] = useHashTab(TABS, "proposals");
  return (
    <>
      <span>{tab}</span>
      <button onClick={() => select("members")} />
    </>
  );
};

const current = () => container.querySelector("span")!.textContent;
const mount = () => act(() => root.render(<Probe />));

beforeEach(() => {
  mockListeners.clear();
  window.history.replaceState(null, "", "/governance?chainId=mainnet");
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it("opens the tab named in the hash on mount", () => {
  window.history.replaceState(null, "", "/governance?chainId=mainnet#members");
  mount();
  expect(current()).toBe("members");
});

it("keeps the default tab for a hash that matches no tab", () => {
  window.history.replaceState(null, "", "/governance?chainId=mainnet#unknown");
  mount();
  expect(current()).toBe("proposals");
});

it("writes the selected tab to the hash without adding a history entry or losing the query", () => {
  mount();
  const length = window.history.length;
  act(() => container.querySelector("button")!.click());
  expect(current()).toBe("members");
  expect(window.location.pathname + window.location.search + window.location.hash).toBe(
    "/governance?chainId=mainnet#members",
  );
  expect(window.history.length).toBe(length);
});

it("follows hash changes after mount", () => {
  mount();
  act(() => {
    window.history.replaceState(null, "", "/governance?chainId=mainnet#members");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
  expect(current()).toBe("members");
});

it.each(["hashChangeComplete", "routeChangeComplete"])("follows Next.js %s without a native hashchange", event => {
  mount();
  act(() => {
    window.history.pushState({}, "", "/governance?chainId=mainnet#members");
    mockListeners.get(event)?.forEach(listener => listener());
  });
  expect(current()).toBe("members");
});

it("stops listening to router events on unmount", () => {
  mount();
  act(() => root.unmount());
  expect(mockListeners.get("hashChangeComplete")?.size ?? 0).toBe(0);
  expect(mockListeners.get("routeChangeComplete")?.size ?? 0).toBe(0);
  root = createRoot(container);
});

it("falls back to the default tab when the hash is removed", () => {
  window.history.replaceState(null, "", "/governance?chainId=mainnet#members");
  mount();
  expect(current()).toBe("members");
  act(() => {
    window.history.replaceState(null, "", "/governance?chainId=mainnet");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
  expect(current()).toBe("proposals");
});
