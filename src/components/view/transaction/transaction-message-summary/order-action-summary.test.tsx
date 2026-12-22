/** @jest-environment jsdom */
import React from "react";
import type { renderToStaticMarkup as renderMarkup } from "react-dom/server";
import { ThemeProvider } from "styled-components";
import theme from "@/styles/theme";
import { ActionAsset, TransactionAction } from "@/types/data-type";
import TransactionActionSummary from "./TransactionActionSummary";

// Stub svg/provider-bound modules, and print amounts, tokens and addresses as plain text.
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
jest.mock("./transfer-render", () => ({
  ...jest.requireActual("./transfer-render"),
  useActionTokenInfos: () => ({}),
  ActionAmount: ({ asset }: { asset: { value: string; assetType: string } }) => (
    <span>{`${asset.value} ${asset.assetType.split(".").pop()}`}</span>
  ),
  TokenLink: ({ tokenKey }: { tokenKey: string }) => <span>{tokenKey.split(".").pop()}</span>,
  TransferAddress: ({ address }: { address: string }) => <span>{address}</span>,
}));

const { renderToStaticMarkup } = jest.requireActual<{ renderToStaticMarkup: typeof renderMarkup }>(
  "react-dom/server.node",
);

const GNS = "gno.land/r/gnoswap/gns.GNS";
const WUGNOT = "gno.land/r/gnoland/wugnot.wugnot";
const GROUP_ID = `${GNS}:${WUGNOT}:5400:0`;

// "token" assets are keyed by their token path, the rest by the order type, like the API.
const action = (
  type: string,
  values: Record<string, string>,
  tokens: Record<string, [string, string]> = {},
): TransactionAction => ({
  tag: "gnoswap",
  realm: "gno.land/r/gnoswap/order/dca/impl/v0",
  type,
  assets: [
    ...Object.entries(tokens).map(([key, [assetType, value]]): ActionAsset => ({ assetType, key, value })),
    ...Object.entries(values).map(([key, value]): ActionAsset => ({ assetType: "gnoswap-dca-order", key, value })),
  ],
});

const render = (actions: TransactionAction[], types: string[]) =>
  renderToStaticMarkup(
    <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
      <TransactionActionSummary actions={actions} types={types} />
    </ThemeProvider>,
  )
    .replace(/<style[^>]*>[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

const limitFill = (filledInput: string, remainingInput: string) =>
  action(
    "fillLimitOrder",
    { order: "2", owner: "g1owner" },
    {
      amountIn: [GNS, "40"],
      userOutput: [WUGNOT, "98"],
      filledInput: [GNS, filledInput],
      remainingInput: [GNS, remainingInput],
      refundedInput: [GNS, "0"],
    },
  );

describe("order action summary", () => {
  it.each([
    ["Sell", GNS],
    ["Buy", WUGNOT],
  ])("shows a created %s limit order next to its approve", (side, baseToken) => {
    const approve: TransactionAction = {
      tag: "grc20",
      realm: "gno.land/p/nt/grc20",
      type: "approve",
      assets: [
        { assetType: GNS, key: "amount", value: "100" },
        { assetType: GNS, key: "spender", value: "g1spender" },
      ],
    };
    const created = action(
      "createLimitOrder",
      { order: "7", baseToken },
      { makingAmount: [GNS, "100"], takingAmount: [WUGNOT, "200"] },
    );

    expect(render([approve, created], ["Approve", "CreateOrder"])).toBe(
      `1. Approve 100 GNS for g1spender 2. Created ${side} Limit Order #7 100 GNS → 200 wugnot`,
    );
  });

  it("shows the cumulative fill percent of a partial fill, rounded down", () => {
    expect(render([limitFill("299999", "1")], ["ExecuteOrder"])).toBe(
      "Partially filled Limit Order #2 40 GNS → 98 wugnot · 99.99% filled",
    );
    expect(render([limitFill("1", "1000000")], ["run"])).toBe(
      "Partially filled Limit Order #2 40 GNS → 98 wugnot · <0.01% filled",
    );
  });

  it("shows a completed fill without a percent", () => {
    expect(render([limitFill("100", "0")], ["ExecuteOrder"])).toBe("Filled Limit Order #2 40 GNS → 98 wugnot");
  });

  it.each([
    ["cancelLimitOrder", "Cancelled"],
    ["expireLimitOrder", "Expired"],
  ])("shows the refund of %s", (type, verb) => {
    const refund = action(type, { order: "3" }, { refundIn: [GNS, "270"] });

    expect(render([refund], ["CancelOrder"])).toBe(`${verb} Limit Order #3 270 GNS refunded`);
  });

  it("does not present a skipped cleanup refund as refunded", () => {
    const skipped = action("cleanupLimitOrderInsufficientBalance", { order: "5" }, { refundAmount: [GNS, "1000"] });

    expect(render([skipped], ["CleanupExpiredOrders"])).toBe(
      "Skipped refund for Limit Order #5 1000 GNS required, insufficient balance",
    );
  });

  it("shows the output token of a created DCA order without its reference quote", () => {
    const created = action(
      "createDcaOrder",
      { order: "1", executionCount: "10" },
      { depositAmount: [GNS, "1000"], referenceAmountOut: [WUGNOT, "0"] },
    );

    expect(render([created], ["CreateOrder"])).toBe("Created DCA Order #1 1000 GNS → wugnot · 10 executions");
  });

  it("shows a group round with its interval", () => {
    const executed = action(
      "executeDcaGroup",
      { groupId: GROUP_ID, round: "15" },
      { executedAmountIn: [GNS, "100"], executedAmountOut: [WUGNOT, "245"] },
    );

    expect(render([executed], ["ExecuteGroup"])).toBe(
      "Executed DCA Group (every 1h 30m) Round #15 100 GNS → 245 wugnot accrued",
    );
  });

  it.each([
    ["30", "245", "30 GNS refunded + 245 wugnot paid"],
    ["30", "0", "30 GNS refunded"],
    ["0", "245", "245 wugnot paid"],
    ["0", "0", ""],
  ])("omits zero legs of a DCA cancel (refunded %s, claimed %s)", (refunded, claimed, legs) => {
    const cancelled = action(
      "cancelDcaOrder",
      { order: "4" },
      { refundedAmount: [GNS, refunded], claimedAmount: [WUGNOT, claimed] },
    );

    expect(render([cancelled], ["CancelOrder"])).toBe(`Cancelled DCA Order #4 ${legs}`.trim());
  });

  it("shows who a claim paid", () => {
    const claimed = action(
      "claimDcaOrder",
      { order: "1", owner: "g1owner", status: "ACTIVE" },
      { claimedAmount: [WUGNOT, "242"] },
    );

    expect(render([claimed], ["Claim"])).toBe("Claimed DCA Order #1 242 wugnot sent to g1owner");
  });

  it("keeps identical fee collections from separate calls", () => {
    const fee = action(
      "collectDcaExecutionFee",
      { round: "0" },
      { forwardedAmount: [WUGNOT, "5"], pendingAmount: [WUGNOT, "0"] },
    );

    expect(render([fee, fee], ["CollectPendingExecutionFee"])).toBe(
      "1. Forwarded DCA execution fees 5 wugnot forwarded 2. Forwarded DCA execution fees 5 wugnot forwarded",
    );
  });
});
