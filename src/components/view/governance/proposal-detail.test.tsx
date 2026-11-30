/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { ThemeProvider } from "styled-components";

import type { GovernanceProposalDetail } from "@/models/api/governance";
import theme from "@/styles/theme";
import ProposalDetail from "./proposal-detail";

jest.mock("@/common/hooks/use-network", () => ({
  useNetwork: () => ({ getUrlWithNetwork: (path: string) => path, gnoWebUrl: null }),
}));
jest.mock("@/components/ui/detail-field", () => ({
  Field: ({ label, children }: { label: React.ReactNode; children: React.ReactNode }) => (
    <dl>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </dl>
  ),
}));
jest.mock("@/components/view/datatable/item/address-copy", () => ({ AddressCopy: () => null }));
jest.mock("@/components/view/datatable/item/tx-hash-copy", () => ({ TxHashCopy: () => null }));
jest.mock("./proposal-markdown", () => ({ __esModule: true, default: () => null }));

const tally = { percent: 0, count: 0, power: 0 };
const proposal: GovernanceProposalDetail = {
  id: 31,
  title: "Proposal 31",
  type: "OTHER",
  status: "ACCEPTED",
  proposer: { address: null, nameTag: "alice" },
  votes: { yes: tally, no: tally, abstain: tally },
  description: "",
  eligibleTiers: [],
  executorPackagePath: null,
  newMember: null,
  createdTx: null,
  turnout: { castMembers: 0, eligibleMembers: null, castPowerPercent: null },
  haltSchedule: null,
  prevId: null,
  nextId: null,
};
let container: HTMLDivElement;
let root: Root;

beforeAll(() => Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }));
beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it.each([
  ["OTHER", "Other"],
  ["UPGRADE", "UPGRADE"],
  ["toString", "toString"],
  ["__proto__", "__proto__"],
  ["", "Unknown"],
])("renders proposal type %s without treating an unsupported type as Other", (type, label) => {
  act(() =>
    root.render(
      <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
        <ProposalDetail proposal={{ ...proposal, type: type as GovernanceProposalDetail["type"] }} />
      </ThemeProvider>,
    ),
  );
  const field = Array.from(container.querySelectorAll("dl")).find(
    element => element.querySelector("dt")?.textContent === "Type",
  )!;
  expect(field.querySelector("dd")?.textContent).toBe(label);
});

it.each([
  [{ castMembers: 5, eligibleMembers: 6, castPowerPercent: 83.333333 }, "5 / 6 members · 83.33% of voting power"],
  [{ castMembers: 1, eligibleMembers: 6, castPowerPercent: 37.5 }, "1 / 6 members · 37.5% of voting power"],
  [
    { castMembers: 3, eligibleMembers: null, castPowerPercent: 50 },
    "3 members (eligible members unknown) · 50% of voting power",
  ],
  [{ castMembers: 2, eligibleMembers: 6, castPowerPercent: null }, "2 / 6 members"],
])("renders turnout %j with a single percentage", (turnout, text) => {
  act(() =>
    root.render(
      <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
        <ProposalDetail proposal={{ ...proposal, turnout }} />
      </ThemeProvider>,
    ),
  );
  const field = Array.from(container.querySelectorAll("dl")).find(
    element => element.querySelector("dt")?.textContent === "Turnout",
  )!;
  expect(field.querySelector("dd")?.textContent).toBe(text);
});

describe("Halt field", () => {
  const stats = { height: 1_000_000, avgBlockTime: "3.50", observedAt: Date.UTC(2026, 11, 1) };
  const renderHalt = (haltSchedule: GovernanceProposalDetail["haltSchedule"], blockStats?: typeof stats) => {
    act(() =>
      root.render(
        <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
          <ProposalDetail proposal={{ ...proposal, haltSchedule }} blockStats={blockStats} />
        </ThemeProvider>,
      ),
    );
    return Array.from(container.querySelectorAll("dl")).find(
      element => element.querySelector("dt")?.textContent === "Halt",
    );
  };

  it("is omitted without a halt schedule", () => {
    expect(renderHalt(null, stats)).toBeUndefined();
  });

  it("shows the pending block with an estimated time and the time left", () => {
    const text = renderHalt({ haltHeight: 1_001_500, superseded: false }, stats)!.querySelector("dd")!.textContent!;
    expect(text).toMatch(/^Block 1,001,500 · ≈ \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} \(UTC.*\)in 1 hour$/);
  });

  it.each([undefined, { ...stats, avgBlockTime: "0.00" }])(
    "shows only the block while the estimate is unavailable (%j)",
    blockStats => {
      expect(
        renderHalt({ haltHeight: 1_001_500, superseded: false }, blockStats)!.querySelector("dd")!.textContent,
      ).toBe("Block 1,001,500 · -");
    },
  );

  it.each([1_000_000, 999_000])("links the block once the chain reached it (halt %i, height 1,000,000)", haltHeight => {
    const dd = renderHalt({ haltHeight, superseded: false }, stats)!.querySelector("dd")!;
    expect(dd.textContent).toBe(`Halted at block ${haltHeight.toLocaleString("en-US")}`);
    expect(dd.querySelector("a")?.getAttribute("href")).toBe(`/block/${haltHeight}`);
  });

  it("reports a cancelled halt without an estimate", () => {
    expect(renderHalt({ haltHeight: 0, superseded: false }, stats)!.querySelector("dd")!.textContent).toBe(
      "Halt cancelled",
    );
  });

  it("does not present a superseded halt as pending", () => {
    expect(renderHalt({ haltHeight: 1_001_500, superseded: true }, stats)!.querySelector("dd")!.textContent).toBe(
      "Superseded by a later halt",
    );
  });
});
