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

const setup = (props: { canHover: boolean; tapToOpen?: boolean }) => {
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
  window.matchMedia = ((query: string) => ({
    matches: query === "(hover: hover)" && props.canHover,
  })) as unknown as typeof window.matchMedia;
  jest.useFakeTimers();
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const onParentKeyDown = jest.fn();

  act(() =>
    root.render(
      <RecoilRoot>
        <div onKeyDown={onParentKeyDown}>
          <Tooltip content="Full text" openOnFocus tapToOpen={props.tapToOpen}>
            <span tabIndex={0}>cut</span>
          </Tooltip>
          <Tooltip content="Other text" openOnFocus tapToOpen={props.tapToOpen}>
            <span tabIndex={0}>other</span>
          </Tooltip>
        </div>
      </RecoilRoot>,
    ),
  );

  const [trigger, otherTrigger] = Array.from(container.querySelectorAll<HTMLElement>("span[tabindex]"));
  const flush = (action: () => void) =>
    act(() => {
      action();
      jest.runAllTimers();
    });
  // A closed popup stays in the DOM, hidden, until its leave motion ends
  const openTexts = () =>
    Array.from(document.querySelectorAll(".ant-tooltip:not(.ant-tooltip-hidden)")).map(popup => popup.textContent);
  const isOpen = () =>
    !!document.querySelector(".ant-tooltip:not(.ant-tooltip-hidden)")?.textContent?.includes("Full text");
  const cleanup = () => {
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  };
  return { trigger, otherTrigger, flush, isOpen, openTexts, cleanup, onParentKeyDown };
};

const fire = (target: HTMLElement, type: string) => target.dispatchEvent(new Event(type, { bubbles: true }));

describe("tapToOpen tooltip on a touch screen", () => {
  it("opens on a completed tap and closes when something scrolls", () => {
    const { trigger, flush, isOpen, cleanup } = setup({ canHover: false, tapToOpen: true });

    // Order of a tap: the browser focuses the element before the click, and the click must not close it again
    flush(() => fire(trigger, "pointerdown"));
    flush(() => fire(trigger, "touchstart"));
    expect(isOpen()).toBe(false);
    flush(() => trigger.focus());
    expect(isOpen()).toBe(false);
    flush(() => trigger.click());
    expect(isOpen()).toBe(true);

    flush(() => document.dispatchEvent(new Event("scroll")));
    expect(isOpen()).toBe(false);
    cleanup();
  });

  it("stays closed when a swipe starts on it and scrolls the table, as no click follows", () => {
    const { trigger, flush, isOpen, cleanup } = setup({ canHover: false, tapToOpen: true });

    flush(() => fire(trigger, "pointerdown"));
    flush(() => fire(trigger, "touchstart"));
    flush(() => document.dispatchEvent(new Event("scroll")));
    flush(() => fire(trigger, "pointercancel"));
    flush(() => fire(trigger, "touchend"));
    expect(isOpen()).toBe(false);
    cleanup();
  });

  it("opens on keyboard focus, and reopens with Enter or Space after Escape", () => {
    const { trigger, flush, isOpen, cleanup } = setup({ canHover: false, tapToOpen: true });

    flush(() => trigger.focus());
    expect(isOpen()).toBe(true);

    for (const key of ["Enter", " "]) {
      flush(() => trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
      expect(isOpen()).toBe(false);
      flush(() => trigger.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true })));
      expect(isOpen()).toBe(true);
    }
    cleanup();
  });

  it("keeps only the focused cell's tooltip open when Tab moves on", () => {
    const { trigger, otherTrigger, flush, openTexts, cleanup } = setup({ canHover: false, tapToOpen: true });

    flush(() => trigger.focus());
    expect(openTexts()).toEqual(["Full text"]);

    flush(() => otherTrigger.focus());
    expect(openTexts()).toEqual(["Other text"]);

    flush(() => otherTrigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(openTexts()).toEqual([]);
    cleanup();
  });

  it("closes a tooltip reopened with Space once focus leaves its cell", () => {
    const { trigger, flush, openTexts, cleanup } = setup({ canHover: false, tapToOpen: true });

    flush(() => trigger.focus());
    flush(() => trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    flush(() => trigger.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true })));
    expect(openTexts()).toEqual(["Full text"]);

    flush(() => trigger.blur());
    expect(openTexts()).toEqual([]);
    cleanup();
  });

  it("keeps opening on keyboard focus where the device can hover", () => {
    const { trigger, flush, isOpen, cleanup } = setup({ canHover: true, tapToOpen: true });

    flush(() => trigger.focus());
    expect(isOpen()).toBe(true);
    cleanup();
  });
});

describe("hover tooltip and the Escape key", () => {
  it("closes only the popup, keeps the focus and does not reach the parent", () => {
    const { trigger, flush, isOpen, cleanup, onParentKeyDown } = setup({ canHover: true });

    flush(() => trigger.focus());
    expect(isOpen()).toBe(true);

    flush(() => trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(onParentKeyDown).not.toHaveBeenCalled();
    cleanup();
  });

  it("passes Escape on while the tooltip is closed", () => {
    const { trigger, flush, cleanup, onParentKeyDown } = setup({ canHover: true });

    flush(() => trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(onParentKeyDown).toHaveBeenCalledTimes(1);
    cleanup();
  });
});
