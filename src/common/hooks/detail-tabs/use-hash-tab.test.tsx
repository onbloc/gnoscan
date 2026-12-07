/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";

import { useHashTab } from "./use-hash-tab";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const TABS = ["proposals", "members"] as const;
type Tab = (typeof TABS)[number];

let container: HTMLDivElement;
let root: Root;

const Probe = () => {
  const [tab, setTab] = React.useState<Tab>("proposals");
  const select = useHashTab(TABS, setTab);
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
