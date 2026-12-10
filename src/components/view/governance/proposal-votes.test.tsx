/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { ThemeProvider } from "styled-components";

import theme from "@/styles/theme";
import { GovernanceVote } from "@/models/api/governance";
import ProposalVotes from "./proposal-votes";

jest.mock("@/common/hooks/use-network", () => ({
  useNetwork: () => ({ getUrlWithNetwork: (url: string) => url }),
}));
jest.mock("@/components/view/datatable/item/address-copy", () => ({
  AddressCopy: ({ address }: { address: string }) => <i data-address={address} />,
}));
jest.mock("@/components/ui/tooltip/copy-tooltip", () => ({
  CopyTooltip: ({ copyText }: { copyText: string }) => <i data-copy={copyText} />,
}));
jest.mock("@/components/view/datatable/item/tx-hash-copy", () => ({
  TxHashCopy: ({ txHash }: { txHash: string }) => <a href={`/transactions/details?txhash=${txHash}`}>{txHash}</a>,
}));
jest.mock(
  "@/components/view/common/table-skeleton/TableSkeleton",
  () =>
    function TableSkeleton() {
      return <div>Loading votes</div>;
    },
);
jest.mock("@/components/view/common/list-pagination/ListPagination", () => ({
  ListPagination: () => <nav aria-label="Vote pagination" />,
}));

let container: HTMLDivElement;
let root: Root;
const vote: GovernanceVote = {
  voter: { address: null, nameTag: "alice" },
  tier: "T1",
  choice: "YES",
  power: 1.25,
  txHash: null,
  votedAt: "2026-11-25T05:02:11Z",
};

beforeEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState({ key: "proposal-entry" }, "", "/governance/20");
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  Reflect.deleteProperty(globalThis, "ResizeObserver");
});

const render = (votes: GovernanceVote[], isError = false) => {
  act(() =>
    root.render(
      <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
        <ProposalVotes
          votes={votes}
          totalCount={votes.length}
          isLoading={false}
          isError={isError}
          onRetry={jest.fn()}
          pagination={{
            page: 1,
            pageSize: 40,
            totalCount: votes.length,
            isSettled: !isError,
            scope: "20",
            onChangePage: jest.fn(),
          }}
        />
      </ThemeProvider>,
    ),
  );
};

it("writes #votes to the URL when the Votes tab is clicked", () => {
  window.history.replaceState({ key: "proposal-entry" }, "", "/governance/20?chainId=mainnet");
  render([vote]);
  act(() => container.querySelector<HTMLElement>("#proposal-votes-tab")!.click());
  expect(window.location.pathname + window.location.search + window.location.hash).toBe(
    "/governance/20?chainId=mainnet#votes",
  );
});

it("scrolls to the Votes tab for a #votes deep link", () => {
  const scrollIntoView = jest.fn();
  Object.assign(Element.prototype, { scrollIntoView });
  Object.assign(globalThis, {
    ResizeObserver: jest.fn(() => ({ observe: jest.fn(), disconnect: jest.fn() })),
  });
  window.history.replaceState({ key: "deep-link-entry" }, "", "/governance/20#votes");
  // Element has no layout in jsdom: report it away from the viewport top.
  jest.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ top: 500 } as DOMRect);
  render([vote]);
  expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
});

it("exposes the Votes tab as the #votes fragment target for same-page navigation", () => {
  render([vote]);
  const target = document.getElementById("votes");
  expect(target?.getAttribute("role")).toBe("tablist");
  expect(target?.querySelector("#proposal-votes-tab")).not.toBeNull();
});

it("keeps an unresolved voter unlinked and suppresses both transaction and time when no transaction was found", () => {
  render([vote]);
  const cells = container.querySelectorAll("tbody td");
  expect(cells[0].textContent).toBe("alice");
  expect(cells[0].querySelector("a, button")).toBeNull();
  expect(cells[3].textContent).toBe("1.25");
  expect(cells[4].textContent).toBe("-");
  expect(cells[5].textContent).toBe("-");
});

it("makes the horizontally scrolling table keyboard-focusable with an accessible name", () => {
  render([vote]);
  const region = container.querySelector('[role="region"]')!;
  expect(region.getAttribute("aria-label")).toBe("Votes table");
  expect(region.getAttribute("tabindex")).toBe("0");
  expect(region.querySelector("table")).not.toBeNull();
});

it("shows a named voter as a name linked to the account", () => {
  render([{ ...vote, voter: { address: "g1alice", nameTag: "alice" } }]);
  const cell = container.querySelector("tbody td")!;
  expect(cell.textContent).toBe("alice");
  expect(cell.querySelector("a")?.getAttribute("href")).toBe("/account/g1alice");
  expect(cell.querySelector("[data-address]")).toBeNull();
  expect(cell.querySelector("[data-copy]")?.getAttribute("data-copy")).toBe("g1alice");
});

it("falls back to the address for a voter without a name", () => {
  render([{ ...vote, voter: { address: "g1bob", nameTag: null } }]);
  const cell = container.querySelector("tbody td")!;
  expect(cell.querySelector("[data-address]")?.getAttribute("data-address")).toBe("g1bob");
  expect(cell.querySelector("a")).toBeNull();
});

it("shows absolute vote times only for transactions with a known timestamp", () => {
  render([
    { ...vote, txHash: "ABC" },
    { ...vote, txHash: "DEF", votedAt: null },
  ]);
  const rows = container.querySelectorAll("tbody tr");
  expect(rows[0].querySelector("a")?.getAttribute("href")).toBe("/transactions/details?txhash=ABC");
  expect(rows[0].querySelectorAll("td")[5].textContent).toMatch(/^2026-11-\d{2} \d{2}:\d{2}:\d{2}$/);
  expect(rows[0].querySelectorAll("td")[5].textContent).not.toContain("ago");
  expect(rows[1].querySelectorAll("td")[5].textContent).toBe("-");
});

it("keeps malformed nonempty timestamps out of the vote table", () => {
  render([{ ...vote, txHash: "ABC", votedAt: "not-a-date" }]);
  const cells = container.querySelectorAll("tbody td");
  expect(cells[4].querySelector("a")?.textContent).toBe("ABC");
  expect(cells[5].textContent).toBe("-");
  expect(container.textContent).not.toContain("Invalid Date");
});

it("preserves local interpretation and the absolute format for timezone-free timestamps", () => {
  render([{ ...vote, txHash: "ABC", votedAt: "2026-11-25T05:02:11" }]);
  expect(container.querySelectorAll("tbody td")[5].textContent).toBe("2026-11-25 05:02:11");
});

it("distinguishes a failed vote request from an empty vote list", () => {
  render([], true);
  expect(container.querySelector('[role="alert"]')?.textContent).toContain("Unable to load votes");
  expect(container.textContent).not.toContain("No votes yet");
  expect(container.querySelector("nav[aria-label='Vote pagination']")).not.toBeNull();
  render([]);
  expect(container.textContent).toContain("No votes yet");
});
