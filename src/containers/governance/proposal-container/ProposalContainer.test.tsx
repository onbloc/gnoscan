/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { ThemeProvider } from "styled-components";

import theme from "@/styles/theme";
import ProposalContainer from "./ProposalContainer";

let mockCustom = false;
let mockError: Error | null = null;
let mockProposalData: unknown;
const mockProposalQuery = jest.fn();
const mockVotesQuery = jest.fn();
const mockBlockStatsQuery = jest.fn();
const mockHaltBlockQuery = jest.fn();
const mockDetailProps = jest.fn();
let mockBlockStatsData: unknown;
let mockBlockData: unknown;

jest.mock("@/common/hooks/provider/use-network-provider", () => ({
  useNetworkProvider: () => ({
    isCustomNetwork: mockCustom,
    currentNetwork: { chainId: "testnet", apiUrl: "https://api.testnet" },
  }),
}));
jest.mock("@/common/hooks/common/use-list-pagination", () => ({ useListPagination: () => [1, jest.fn()] }));
jest.mock("@/common/react-query/governance/queries", () => ({
  useGetGovernanceProposal: (...args: unknown[]) => {
    mockProposalQuery(...args);
    return { data: mockProposalData, isError: !!mockError, error: mockError, isSuccess: false, refetch: jest.fn() };
  },
  useGetGovernanceProposalVotes: (...args: unknown[]) => {
    mockVotesQuery(...args);
    return { data: undefined, isPending: true, isError: false, isSuccess: false, refetch: jest.fn() };
  },
}));
jest.mock("@/common/react-query/statistics", () => ({
  useGetSummaryBlocks: (...args: unknown[]) => {
    mockBlockStatsQuery(...args);
    return { data: mockBlockStatsData, dataUpdatedAt: 0 };
  },
}));
jest.mock("@/common/react-query/block/api", () => ({
  useGetBlockByHeight: (...args: unknown[]) => {
    mockHaltBlockQuery(...args);
    return { data: mockBlockData };
  },
}));
jest.mock("@/layouts/governance/ProposalLayout", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));
jest.mock("@/components/view/governance/proposal-detail", () => (props: unknown) => {
  mockDetailProps(props);
  return null;
});
jest.mock("@/components/view/governance/proposal-votes", () => () => null);
jest.mock(
  "@/components/view/common/table-skeleton/TableSkeleton",
  () =>
    function TableSkeleton() {
      return <div>Loading proposal</div>;
    },
);

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  mockCustom = false;
  mockError = null;
  mockProposalData = undefined;
  mockProposalQuery.mockClear();
  mockVotesQuery.mockClear();
  mockBlockStatsQuery.mockClear();
  mockHaltBlockQuery.mockClear();
  mockDetailProps.mockClear();
  mockBlockData = undefined;
  mockBlockStatsData = undefined;
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const render = (id = "20", isReady = true) => {
  act(() =>
    root.render(
      <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
        <ProposalContainer id={id} isReady={isReady} />
      </ThemeProvider>,
    ),
  );
};

it("does not mount governance query hooks on custom networks", () => {
  mockCustom = true;
  render();
  expect(container.textContent).toContain("not supported on custom networks");
  expect(mockProposalQuery).not.toHaveBeenCalled();
  expect(mockVotesQuery).not.toHaveBeenCalled();
});

it("shows a loading state rather than a not-found result while the route is not ready", () => {
  render("", false);
  expect(container.querySelector('[aria-label="Loading proposal"]')).not.toBeNull();
  expect(mockProposalQuery).toHaveBeenLastCalledWith("", { enabled: false });
  expect(container.textContent).not.toContain("Invalid");
});

it.each(["invalid", "-1", "1.5", "9007199254740992"])("rejects invalid ID %s without enabling requests", id => {
  render(id);
  expect(container.querySelector('[role="alert"]')?.textContent).toContain("Invalid proposal ID");
  expect(mockProposalQuery).toHaveBeenLastCalledWith(id, { enabled: false });
  expect(mockVotesQuery).toHaveBeenLastCalledWith({ id, page: 1, limit: 40 }, { enabled: false });
});

it.each([400, 404, 500])("handles HTTP %s as a meaningful proposal state without nested response data", status => {
  mockError = Object.assign(new Error("Request failed"), { isAxiosError: true, response: { status } });
  render();
  if (status === 400) expect(container.textContent).toContain("Invalid proposal ID");
  else if (status === 404) expect(container.textContent).toContain("Proposal #20 was not found");
  else expect(container.querySelector('[role="alert"]')?.textContent).toContain("Unable to load this proposal");
  expect(container.textContent).not.toContain("No votes yet");
});

it.each([
  [undefined, false],
  [null, false],
  [{ haltHeight: 1_001_500, superseded: false }, true],
  [{ haltHeight: 1_001_500, superseded: true }, false],
  [{ haltHeight: 0, superseded: false }, false],
])("requests block stats only for a pending halt: %j -> %s", (haltSchedule, enabled) => {
  mockProposalData = haltSchedule === undefined ? undefined : { haltSchedule };
  render();
  expect(mockBlockStatsQuery).toHaveBeenLastCalledWith({ enabled });
});

it("does not request block stats before the route is ready", () => {
  mockProposalData = { haltSchedule: { haltHeight: 1_001_500, superseded: false } };
  render("20", false);
  expect(mockBlockStatsQuery).toHaveBeenLastCalledWith({ enabled: false });
});

it.each([
  [{ haltHeight: 1_001_500, superseded: false }, 1_001_500, true],
  [{ haltHeight: 1_001_500, superseded: false }, 1_001_499, false],
  [{ haltHeight: 1_001_500, superseded: true }, 2_000_000, false],
  [{ haltHeight: 0, superseded: false }, 2_000_000, false],
])("requests the halt block only once the chain reached it: %j at height %i -> %s", (haltSchedule, height, enabled) => {
  mockProposalData = { haltSchedule };
  mockBlockStatsData = { data: { height, avgBlockTime: "3.50" } };
  render();
  expect(mockHaltBlockQuery).toHaveBeenLastCalledWith(String(haltSchedule.haltHeight), { enabled });
});

it("does not request the halt block while block stats are unavailable", () => {
  mockProposalData = { haltSchedule: { haltHeight: 1_001_500, superseded: false } };
  render();
  expect(mockHaltBlockQuery).toHaveBeenLastCalledWith("1001500", { enabled: false });
});

it.each([
  [{ haltHeight: 1_001_500, superseded: false }, 1_000_000, true],
  [{ haltHeight: 1_001_500, superseded: false }, 1_001_500, false],
  [{ haltHeight: 1_001_500, superseded: true }, 1_000_000, false],
])("requests the reported block for the estimate: %j at height %i -> %s", (haltSchedule, height, enabled) => {
  mockProposalData = { haltSchedule };
  mockBlockStatsData = { data: { height, avgBlockTime: "3.50" } };
  render();
  expect(mockHaltBlockQuery).toHaveBeenCalledWith(String(height), { enabled });
});

it("bases the estimate on the reported block timestamp, not on when the stats were fetched", () => {
  mockProposalData = { haltSchedule: { haltHeight: 1_001_500, superseded: false } };
  mockBlockStatsData = { data: { height: 1_000_000, avgBlockTime: "3.50" } };
  mockBlockData = { data: { timestamp: "2026-12-01T00:00:00Z" } };
  render();
  expect(mockDetailProps.mock.lastCall?.[0].blockStats).toEqual({
    height: 1_000_000,
    avgBlockTime: "3.50",
    blockTime: Date.UTC(2026, 11, 1),
  });
});

it("withholds the block timestamp until the reported block loads", () => {
  mockProposalData = { haltSchedule: { haltHeight: 1_001_500, superseded: false } };
  mockBlockStatsData = { data: { height: 1_000_000, avgBlockTime: "3.50" } };
  render();
  expect(mockDetailProps.mock.lastCall?.[0].blockStats.blockTime).toBeUndefined();
});
