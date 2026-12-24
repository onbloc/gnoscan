/** @jest-environment jsdom */
import React from "react";
import type { renderToStaticMarkup as renderMarkup } from "react-dom/server";
import { ThemeProvider } from "styled-components";
import theme from "@/styles/theme";
import { TransactionContractModel } from "@/repositories/api/transaction/response";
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
jest.mock("@/common/hooks/use-network", () => ({
  useNetwork: () => ({ getUrlWithNetwork: (uri: string) => `${uri}&chainId=test` }),
}));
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

const dcaCall = (funcType: string) =>
  ({ pkgPath: "gno.land/r/gnoswap/order/dca", funcType }) as TransactionContractModel;
const limitCall = (funcType: string) =>
  ({ pkgPath: "gno.land/r/gnoswap/order/limit", funcType }) as TransactionContractModel;
// A call into some other realm, which may call into the order realms itself.
const otherCall = { pkgPath: "gno.land/r/example/bot", funcType: "Run" } as TransactionContractModel;

const renderHtml = (
  actions: TransactionAction[],
  types: string[],
  messages?: TransactionContractModel[],
  txHash = "",
) =>
  renderToStaticMarkup(
    <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
      <TransactionActionSummary actions={actions} txHash={txHash} types={types} messages={messages} />
    </ThemeProvider>,
  );

const render = (actions: TransactionAction[], types: string[], messages?: TransactionContractModel[]) =>
  renderHtml(actions, types, messages)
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

const linkedOrder = (type: string, order: string, createdTxHash?: string): TransactionAction => ({
  ...action(type, {}, { refundIn: [GNS, "270"] }),
  assets: [
    { assetType: "gnoswap-limit-order", key: "order", value: order, createdTxHash },
    { assetType: GNS, key: "refundIn", value: "270" },
  ],
});

const hrefs = (html: string) => Array.from(html.matchAll(/href="([^"]*)"/g), match => match[1]);

describe("order action summary", () => {
  it("links an order number to the tx that created the order", () => {
    expect(hrefs(renderHtml([linkedOrder("cancelLimitOrder", "3", "ab12".repeat(16))], ["CancelOrder"]))).toEqual([
      `/transactions/details?txhash=${"AB12".repeat(16)}&amp;chainId=test`,
    ]);
    expect(hrefs(renderHtml([linkedOrder("cancelLimitOrder", "3")], ["CancelOrder"]))).toEqual([]);
  });

  it.each([
    ["lowercase hex", "cd".repeat(32)],
    ["uppercase hex", "CD".repeat(32)],
    ["base64", Buffer.from("cd".repeat(32), "hex").toString("base64")],
  ])("does not link an order created by the viewed tx, given as %s", (_, txHash) => {
    const actions = [
      linkedOrder("cancelLimitOrder", "7", "Cd".repeat(32)),
      linkedOrder("expireLimitOrder", "3", "ef".repeat(32)),
    ];

    expect(hrefs(renderHtml(actions, ["run"], undefined, txHash))).toEqual([
      `/transactions/details?txhash=${"EF".repeat(32)}&amp;chainId=test`,
    ]);
  });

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
      "Partially Filled Limit Order #2 40 GNS → 98 wugnot · 99.99% filled",
    );
    expect(render([limitFill("1", "1000000")], ["run"])).toBe(
      "Partially Filled Limit Order #2 40 GNS → 98 wugnot · <0.01% filled",
    );
  });

  it("does not round a fill percent up across a shown digit", () => {
    // 0.00999999999999999999888...%
    expect(render([limitFill("900000000000000", "8999100000000000001")], ["ExecuteOrder"])).toBe(
      "Partially Filled Limit Order #2 40 GNS → 98 wugnot · <0.01% filled",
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

  it("shows a group round with its group id", () => {
    const executed = action(
      "executeDcaGroup",
      { groupId: GROUP_ID, round: "15" },
      { executedAmountIn: [GNS, "100"], executedAmountOut: [WUGNOT, "245"] },
    );

    expect(render([executed], ["ExecuteGroup"])).toBe(
      "Executed DCA Group GNS:wugnot:5400:0 · Round #15 100 GNS → 245 wugnot accrued",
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

  const claim = (order: string, claimed: string, groupId = GROUP_ID, status = "ACTIVE") =>
    action("claimDcaOrder", { order, owner: `g1owner${order}`, groupId, status }, { claimedAmount: [WUGNOT, claimed] });

  const groupClaim = (claimedOrderCount: string, nextCursor = "0") =>
    action("claimDcaGroupOrders", { groupId: GROUP_ID, claimedOrderCount, nextCursor });

  const groupLine = (count: string) => `DCA Group GNS:wugnot:5400:0 · ${count} paid/completed`;

  it("merges the payouts of a group claim into one line, summed exactly", () => {
    const actions = [claim("1", "9007199254740993"), claim("2", "2"), groupClaim("2")];

    expect(render(actions, ["ClaimGroupOrders"], [dcaCall("ClaimGroupOrders")])).toBe(
      `Claimed ${groupLine("2 orders")} · 9007199254740995 wugnot distributed`,
    );
  });

  it("leaves a payout of another group on its own line", () => {
    const actions = [claim("1", "5"), claim("2", "7", `${GNS}:${WUGNOT}:60:0`), groupClaim("1")];

    expect(render(actions, ["ClaimGroupOrders"], [dcaCall("ClaimGroupOrders")])).toBe(
      `1. Claimed DCA Order #2 7 wugnot sent to g1owner2 2. Claimed ${groupLine("1 order")} · 5 wugnot distributed`,
    );
  });

  it.each([
    ["a direct single claim", [dcaCall("ClaimGroupOrders"), dcaCall("Claim")]],
    ["a call that may claim from inside", [dcaCall("ClaimGroupOrders"), otherCall]],
    [
      "a same-named function of another realm",
      [{ pkgPath: "gno.land/r/example/bot", funcType: "ClaimGroupOrders" } as TransactionContractModel],
    ],
    ["only part of the messages loaded", undefined],
  ])("does not total the payouts with %s", (_, messages) => {
    const rendered = render([claim("1", "5"), groupClaim("1")], ["ClaimGroupOrders"], messages);

    expect(rendered).toContain("Claimed DCA Order #1 5 wugnot sent to g1owner1");
    expect(rendered).not.toContain("distributed");
  });

  it("does not total the payouts of two claims of one group", () => {
    const actions = [claim("1", "5"), groupClaim("1", "3"), groupClaim("1")];
    const rendered = render(actions, ["ClaimGroupOrders"], [dcaCall("ClaimGroupOrders")]);

    expect(rendered).toContain("Claimed DCA Order #1 5 wugnot sent to g1owner1");
    expect(rendered).not.toContain("distributed");
  });

  it("shows a group claim that paid nothing as processed", () => {
    expect(render([groupClaim("0")], ["ClaimGroupOrders"])).toBe(`Processed ${groupLine("0 orders")}`);
  });

  it("keeps the released log count of a group claim that paid nothing", () => {
    const released = action("claimDcaGroupOrders", {
      groupId: GROUP_ID,
      claimedOrderCount: "0",
      releasedExecutionLogCount: "3",
    });

    expect(render([releaseLogs("9"), released], ["ClaimGroupOrders"], [dcaCall("ClaimGroupOrders")])).toBe(
      `Processed ${groupLine("0 orders")} · 3 execution logs released`,
    );
  });

  it.each([
    ["a direct CancelOrder", "5", [dcaCall("CancelOrder")], "Completed DCA Order #1 5 wugnot sent to g1owner1"],
    ["a direct Claim", "5", [dcaCall("Claim")], "Claimed DCA Order #1 5 wugnot sent to g1owner1"],
    [
      "a CancelOrder next to another call",
      "5",
      [dcaCall("CancelOrder"), otherCall],
      "Claimed DCA Order #1 5 wugnot sent to g1owner1",
    ],
    ["an empty payout", "0", [dcaCall("Claim")], "Completed DCA Order #1"],
  ])("reads a completed order's payout from %s", (_, claimed, messages, expected) => {
    expect(render([claim("1", claimed, GROUP_ID, "COMPLETED")], ["CancelOrder"], messages)).toBe(expected);
  });

  const expired = (order: string, token: string, refund: string) =>
    action("expireLimitOrder", { order }, { refundIn: [token, refund] });

  it("merges a cleanup batch into one line", () => {
    const actions = [expired("1", GNS, "30"), expired("2", GNS, "12")];

    expect(render(actions, ["CleanupExpiredOrders"], [limitCall("CleanupExpiredOrders")])).toBe(
      "Cleaned up 2 expired Limit orders · 42 GNS refunded to order owners",
    );
  });

  it("totals the refunds of each token separately", () => {
    const actions = [expired("1", GNS, "30"), expired("2", WUGNOT, "12")];

    expect(render(actions, ["CleanupExpiredOrders"], [limitCall("CleanupExpiredOrders")])).toBe(
      "Cleaned up 2 expired Limit orders · 30 GNS + 12 wugnot refunded to order owners",
    );
  });

  it("reads a cleanup by ids as a count only", () => {
    const actions = [expired("1", GNS, "30"), expired("2", GNS, "12")];

    expect(render(actions, ["CleanupExpiredOrdersByIDs"], [limitCall("CleanupExpiredOrdersByIDs")])).toBe(
      "Cleaned up 2 expired Limit orders",
    );
  });

  it.each([
    ["a second cleanup call", [limitCall("CleanupExpiredOrdersByIDs"), limitCall("CleanupExpiredOrdersByIDs")]],
    ["the owner also cancelling", [limitCall("CleanupExpiredOrders"), limitCall("CancelOrder")]],
    ["a call that may cancel from inside", [limitCall("CleanupExpiredOrders"), otherCall]],
  ])("does not count expired orders as cleaned up with %s", (_, messages) => {
    const actions = [expired("1", GNS, "30"), expired("2", GNS, "12")];

    expect(render(actions, ["CleanupExpiredOrders"], messages)).toBe(
      "1. Expired Limit Order #1 30 GNS refunded 2. Expired Limit Order #2 12 GNS refunded",
    );
  });

  const releaseLogs = (order: string, groupId = GROUP_ID) => action("releaseDcaExecutionLogs", { order, groupId });

  // A payout's fee names its group; a direct collection has no groupId.
  const feeCollection = (groupId?: string) =>
    action(
      "collectDcaExecutionFee",
      { round: "0", ...(groupId && { groupId }) },
      { forwardedAmount: [WUGNOT, "5"], pendingAmount: [WUGNOT, "0"] },
    );

  it("hides fee forwarding and log release behind the action that caused them", () => {
    const actions = [claim("1", "5"), releaseLogs("1"), feeCollection(GROUP_ID)];

    expect(render(actions, ["Claim"])).toBe("Claimed DCA Order #1 5 wugnot sent to g1owner1");
  });

  it("hides the log releases of a merged group claim", () => {
    const actions = [claim("1", "5"), releaseLogs("9"), groupClaim("1")];

    expect(render(actions, ["ClaimGroupOrders"], [dcaCall("ClaimGroupOrders")])).toBe(
      `Claimed ${groupLine("1 order")} · 5 wugnot distributed`,
    );
  });

  it("keeps a direct fee collection next to an unrelated order action", () => {
    expect(render([claim("1", "5"), feeCollection()], ["run"])).toBe(
      "1. Claimed DCA Order #1 5 wugnot sent to g1owner1 2. Forwarded pending DCA execution fees 5 wugnot forwarded",
    );
  });

  it("keeps a log release that no other action explains", () => {
    const executed = action(
      "executeDcaGroup",
      { groupId: GROUP_ID, round: "1" },
      { executedAmountIn: [GNS, "1"], executedAmountOut: [WUGNOT, "1"] },
    );

    // A group round never releases logs, so it doesn't explain one.
    expect(render([executed, releaseLogs("9")], ["run"])).toContain("2. Released execution logs for DCA Order #9");
  });

  it("does not report a rejected fee as forwarded", () => {
    const rejected = action(
      "collectDcaExecutionFee",
      { round: "0" },
      { forwardedAmount: [WUGNOT, "0"], pendingAmount: [WUGNOT, "5"] },
    );

    expect(render([rejected], ["CollectPendingExecutionFee"])).toBe("DCA execution fees 5 wugnot pending");
  });

  it("keeps identical fee collections from separate calls", () => {
    expect(render([feeCollection(), feeCollection()], ["CollectPendingExecutionFee"])).toBe(
      "1. Forwarded pending DCA execution fees 5 wugnot forwarded 2. Forwarded pending DCA execution fees 5 wugnot forwarded",
    );
  });
});
