/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { ThemeProvider } from "styled-components";
import dayjs from "dayjs";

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
jest.mock("@/components/view/datatable/item/address-copy", () => ({
  AddressCopy: ({ address }: { address: string }) => <i data-address={address} />,
}));
jest.mock("@/assets/svgs/icon-copy.svg", () => () => null);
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
  executedTx: null,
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
  const blockTime = Date.UTC(2026, 11, 1);
  const stats = { height: 1_000_000, avgBlockTime: "3.50", blockTime };
  beforeEach(() => jest.spyOn(Date, "now").mockReturnValue(blockTime));
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });
  const renderHalt = (
    haltSchedule: GovernanceProposalDetail["haltSchedule"],
    blockStats?: Omit<typeof stats, "blockTime"> & { blockTime?: number },
    haltBlockTime?: string | null,
  ) => {
    act(() =>
      root.render(
        <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
          <ProposalDetail
            proposal={{ ...proposal, haltSchedule }}
            blockStats={blockStats}
            haltBlockTime={haltBlockTime}
          />
        </ThemeProvider>,
      ),
    );
    return Array.from(container.querySelectorAll("dl")).find(
      element => element.querySelector("dt")?.textContent === "Halt at",
    );
  };

  it("is omitted without a halt schedule", () => {
    expect(renderHalt(null, stats)).toBeUndefined();
  });

  it("shows the pending block with an estimated time and the time left", () => {
    const text = renderHalt({ haltHeight: 1_001_500, superseded: false }, stats)!.querySelector("dd")!.textContent!;
    expect(text).toMatch(/^Block 1,001,500≈ \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} \(UTC.*\)in 1 hour$/);
  });

  it("shows only the block once the estimate has passed without the chain reaching it", () => {
    const text = renderHalt({ haltHeight: 1_001_500, superseded: false }, stats)!.querySelector("dd")!.textContent;
    expect(text).toContain("in 1 hour");
    jest.spyOn(Date, "now").mockReturnValue(blockTime + 1_500 * 3.5 * 1000);
    expect(renderHalt({ haltHeight: 1_001_500, superseded: false }, stats)!.querySelector("dd")!.textContent).toBe(
      "Block 1,001,500-",
    );
  });

  it("counts down and expires on its own without a re-render", () => {
    jest.restoreAllMocks();
    jest.useFakeTimers({ now: blockTime + 1_500 * 3.5 * 1000 - 35_000 });
    const dd = renderHalt({ haltHeight: 1_001_500, superseded: false }, stats)!.querySelector("dd")!;
    expect(dd.textContent).toContain("in less than a minute");
    act(() => {
      jest.advanceTimersByTime(5 * 60_000);
    });
    expect(dd.textContent).toBe("Block 1,001,500-");
  });

  it("ticks the countdown at minute boundaries without a re-render", () => {
    jest.restoreAllMocks();
    jest.useFakeTimers({ now: blockTime });
    const dd = renderHalt({ haltHeight: 1_001_500, superseded: false }, stats)!.querySelector("dd")!;
    expect(dd.textContent).toContain("in 1 hour");
    act(() => {
      jest.advanceTimersByTime(28 * 60_000);
    });
    expect(dd.textContent).toContain("in 59 mins");
  });

  it.each([undefined, { ...stats, avgBlockTime: "0.00" }, { ...stats, blockTime: undefined }])(
    "shows only the block while the estimate is unavailable (%j)",
    blockStats => {
      expect(
        renderHalt({ haltHeight: 1_001_500, superseded: false }, blockStats)!.querySelector("dd")!.textContent,
      ).toBe("Block 1,001,500-");
    },
  );

  it.each([1_000_000, 999_000])("links the block with its own time once the chain reached it (halt %i)", haltHeight => {
    const haltBlockTime = "2026-10-30T23:30:00Z";
    const dd = renderHalt({ haltHeight, superseded: false }, stats, haltBlockTime)!.querySelector("dd")!;
    const day = dayjs(haltBlockTime).format("YYYY-MM-DD");
    expect(dd.textContent).toMatch(
      new RegExp(`^Block ${haltHeight.toLocaleString("en-US")}${day} \\d{2}:\\d{2}:\\d{2} \\(UTC.*\\)`),
    );
    expect(dd.querySelector("a")?.getAttribute("href")).toBe(`/block/${haltHeight}`);
    expect(dd.textContent).not.toContain("≈");
  });

  it("shows only the linked block while the halt block time is not loaded", () => {
    const dd = renderHalt({ haltHeight: 1_000_000, superseded: false }, stats)!.querySelector("dd")!;
    expect(dd.textContent).toBe("Block 1,000,000");
    expect(dd.querySelector("a")?.getAttribute("href")).toBe("/block/1000000");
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

describe("transaction fields", () => {
  const tx = { hash: "HASH", height: 1_182_292, time: "2026-10-30T08:22:57Z" };
  const labels = () => Array.from(container.querySelectorAll("dl")).map(dl => dl.querySelector("dt")!.textContent);
  const field = (label: string) =>
    Array.from(container.querySelectorAll("dl"))
      .find(dl => dl.querySelector("dt")?.textContent === label)!
      .querySelector("dd")!;
  const renderTx = (overrides: Partial<GovernanceProposalDetail>) =>
    act(() =>
      root.render(
        <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
          <ProposalDetail proposal={{ ...proposal, ...overrides }} />
        </ThemeProvider>,
      ),
    );

  it("orders created, hash, executed, executed hash and halt without a separate timestamp", () => {
    renderTx({ createdTx: tx, executedTx: tx, haltSchedule: { haltHeight: 0, superseded: false } });
    const all = labels();
    const order = ["Created at", "Tx Hash", "Executed at", "Executed Tx Hash", "Halt at"];
    expect(order.map(label => all.indexOf(label))).toEqual(
      [...order.map(label => all.indexOf(label))].sort((a, b) => a - b),
    );
    expect(order.every(label => all.includes(label))).toBe(true);
    expect(all).not.toContain("Timestamp");
    expect(all).not.toContain("Block");
    expect(all).not.toContain("Created Tx");
  });

  it("shows the block link with its time for created and executed", () => {
    renderTx({ createdTx: tx, executedTx: { ...tx, height: 1_182_720 } });
    const day = dayjs(tx.time).format("YYYY-MM-DD");
    expect(field("Created at").textContent).toMatch(
      new RegExp(`^Block 1,182,292${day} \\d{2}:\\d{2}:\\d{2} \\(UTC.*\\)`),
    );
    expect(field("Created at").querySelector("a")?.getAttribute("href")).toBe("/block/1182292");
    expect(field("Executed at").querySelector("a")?.getAttribute("href")).toBe("/block/1182720");
  });

  it("labels the closing tx of a rejected proposal as closed, not executed", () => {
    renderTx({ status: "REJECTED", executedTx: tx });
    const all = labels();
    expect(all).toContain("Closed at");
    expect(all).toContain("Closed Tx Hash");
    expect(all).not.toContain("Executed at");
    expect(all).not.toContain("Executed Tx Hash");
    expect(field("Closed at").querySelector("a")?.getAttribute("href")).toBe("/block/1182292");
  });

  it("shows a dash for an executed tx that is not known yet", () => {
    renderTx({ createdTx: tx, executedTx: null });
    expect(field("Executed at").textContent).toBe("-");
    expect(field("Executed Tx Hash").textContent).toBe("-");
  });

  it("keeps the block when the time is unknown", () => {
    renderTx({ createdTx: { ...tx, time: null } });
    expect(field("Created at").textContent).toBe("Block 1,182,292");
  });
});

it("shows the new member as an address without a tier badge", () => {
  act(() =>
    root.render(
      <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
        <ProposalDetail proposal={{ ...proposal, newMember: { address: "g1newmember", tier: "T1" } }} />
      </ThemeProvider>,
    ),
  );
  const dd = Array.from(container.querySelectorAll("dl"))
    .find(element => element.querySelector("dt")?.textContent === "New Member")!
    .querySelector("dd")!;
  expect(dd.querySelector("[data-address]")?.getAttribute("data-address")).toBe("g1newmember");
  expect(dd.textContent).toBe("");
});
