/** @jest-environment jsdom */
import React from "react";
import type { renderToStaticMarkup as renderMarkup } from "react-dom/server";
import { ThemeProvider } from "styled-components";
import theme from "@/styles/theme";
import { TransactionContractModel } from "@/repositories/api/transaction/response";
import { TransactionAction, TransactionSummaryDetail } from "@/types/data-type";
import TransactionTopSummary from "./TransactionTopSummary";

// Stub svg/provider-bound modules and the summary bodies; only the branch selection is under test.
jest.mock("@/assets/svgs/icon-copy.svg", () => () => null);
jest.mock("@/assets/svgs/icon-gnoscan-symbol-light.svg", () => () => null);
jest.mock("@/assets/svgs/icon-unknown-token.svg", () => () => null);
jest.mock("@/components/ui/tooltip/phishing-warning-tooltip/PhishingWarningTooltip", () => ({
  PhishingWarningTooltip: () => null,
}));
jest.mock("@/common/utils/bech32.utility", () => {
  globalThis.TextEncoder ??= jest.requireActual("node:util").TextEncoder;
  return jest.requireActual("@/common/utils/bech32.utility");
});
jest.mock("@/common/hooks/provider/use-service-provider", () => ({ useServiceProvider: () => ({}) }));
jest.mock("@/common/hooks/provider/use-network-provider", () => ({ useNetworkProvider: () => ({}) }));
jest.mock("./TransactionActionSummary", () => ({
  ...jest.requireActual("./TransactionActionSummary"),
  __esModule: true,
  default: ({ messages }: { messages?: unknown[] }) => <span>{messages ? "[custom+messages]" : "[custom]"}</span>,
}));
jest.mock(
  "./CommonMessageSummary",
  () =>
    function CommonMessageSummary() {
      return <span>[common-message]</span>;
    },
);
jest.mock("./TransactionMessageSummary", () => () => null);
jest.mock(
  "./TransferSummaryLine",
  () =>
    function TransferSummaryLine() {
      return <span>[transfer-line]</span>;
    },
);

const { renderToStaticMarkup } = jest.requireActual<{ renderToStaticMarkup: typeof renderMarkup }>(
  "react-dom/server.node",
);

const GNS = "gno.land/r/gnoswap/gns";

const action = (type: string, tag = "gnoswap"): TransactionAction => ({
  tag,
  realm: "gno.land/r/example",
  type,
  assets: [{ assetType: `${GNS}.GNS`, key: "amount", value: "1" }],
});

const transfer = { assetType: "grc20", tokenId: null, from: "g1a", to: "g1b", amount: { value: "1", denom: GNS } };

const summary = (types: string[], actions: TransactionAction[], transfers: unknown[] = [transfer]) =>
  ({ types, actions, transfers, netTransfers: [] }) as unknown as TransactionSummaryDetail;

const render = (detail: TransactionSummaryDetail, numOfMessage = 1) =>
  renderToStaticMarkup(
    <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
      <TransactionTopSummary
        txHash=""
        messages={[{} as TransactionContractModel]}
        numOfMessage={numOfMessage}
        summary={detail}
      />
    </ThemeProvider>,
  )
    .replace(/<[^>]*>/g, "")
    .trim();

describe("TransactionTopSummary branch selection", () => {
  it.each([
    ["a summary type that matches the action", ["someNewAction"]],
    ["an empty summary type list", []],
    ["a summary type that does not match", ["Execute"]],
  ])("prefers the transfer summary over an action without a renderer (%s)", (_, types) => {
    expect(render(summary(types, [action("someNewAction")]))).toBe("[transfer-line]");
  });

  it("keeps the action summary for an action without a renderer when there is no transfer to show", () => {
    expect(render(summary(["someNewAction"], [action("someNewAction")], []))).toBe("[custom+messages]");
  });

  it("keeps the action summary for an action that has a renderer", () => {
    expect(render(summary(["Burn"], [action("burn", "grc20")]))).toBe("[custom+messages]");
  });

  it("still falls back to the message summary for a filtered action that has a renderer (wugnot Withdraw)", () => {
    expect(render(summary(["Withdraw"], [action("burn", "grc20")]))).toBe("[common-message]");
  });

  it("withholds the messages from the action summary when only some are loaded", () => {
    expect(render(summary(["Burn"], [action("burn", "grc20")]), 2)).toBe("[custom]");
  });
});
