/**
 * @jest-environment jsdom
 */
import React from "react";
import { createRoot } from "react-dom/client";
import { act } from "react-dom/test-utils";
import { RecoilRoot } from "recoil";
import { EllipsisText } from "./ellipsis-text";

jest.mock("@/states", () => {
  const { atom } = jest.requireActual("recoil");
  return { themeState: atom({ key: "themeState", default: "light" }) };
});

// jsdom has no layout: the text width is whatever the test sets, the box is 100px
let textWidth = 80;
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => textWidth });
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 100 });
});

it("becomes focusable when a web font loads and makes the text wider than its unchanged box", async () => {
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
  let fontsLoaded: () => void = () => {};
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      ready: new Promise<void>(resolve => (fontsLoaded = resolve)),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    },
  });
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);

  act(() =>
    root.render(
      <RecoilRoot>
        <EllipsisText>1,234,567</EllipsisText>
      </RecoilRoot>,
    ),
  );
  expect(container.querySelector("[tabindex]")).toBeNull();

  textWidth = 140;
  await act(async () => fontsLoaded());
  expect(container.querySelector("[tabindex]")?.textContent).toBe("1,234,567");

  act(() => root.unmount());
  container.remove();
});
