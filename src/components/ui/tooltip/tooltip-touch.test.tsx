/**
 * @jest-environment jsdom
 */
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { RecoilRoot } from "recoil";
import Tooltip from "./tooltip";

jest.mock("@/states", () => {
  const { atom } = jest.requireActual("recoil");
  return { themeState: atom({ key: "themeState", default: "light" }) };
});

// Opens the tooltip with the keyboard, which goes through the same open handler as a touch or a mouse
const isOpenOnFocus = (child: React.ReactNode, canHover: boolean) => {
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
  // jsdom has no matchMedia; only the hover query is read
  const matchMedia = (query: string) => ({ matches: query === "(hover: hover)" && canHover });
  window.matchMedia = matchMedia as unknown as typeof window.matchMedia;
  jest.useFakeTimers();
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() =>
    root.render(
      <RecoilRoot>
        <Tooltip content="Full text" openOnFocus>
          {child}
        </Tooltip>
      </RecoilRoot>,
    ),
  );
  act(() => {
    (container.querySelector("a, button, [tabindex]") as HTMLElement).focus();
    jest.runAllTimers();
  });

  const isOpen = document.body.textContent?.includes("Full text") ?? false;
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
  return isOpen;
};

describe("hover tooltip on a touch screen", () => {
  it("stays closed over a link, so the first tap follows the link", () => {
    expect(isOpenOnFocus(<a href="/account/g1abc">g1abc</a>, false)).toBe(false);
  });

  it("opens over a link when the device can hover", () => {
    expect(isOpenOnFocus(<a href="/account/g1abc">g1abc</a>, true)).toBe(true);
  });

  it("still opens over an icon that has no link to follow", () => {
    expect(isOpenOnFocus(<span tabIndex={0}>info</span>, false)).toBe(true);
  });

  // The vesting lock on the accounts page and the shared info tooltip are buttons that only disclose the tooltip.
  it("still opens over a button that only shows the tooltip", () => {
    expect(isOpenOnFocus(<button type="button">lock</button>, false)).toBe(true);
  });
});
