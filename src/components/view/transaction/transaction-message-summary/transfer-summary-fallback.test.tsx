/** @jest-environment jsdom */
import { TransactionAction, TransactionSummaryDetail } from "@/types/data-type";
import { hasDisplayActions, hasRenderableActions } from "./TransactionActionSummary";
import { getTransferSummaryLines } from "./transfer-render";

// Stub svg/provider-bound modules that transfer-render pulls in; the logic under test is pure.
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

const GNS = "gno.land/r/gnoswap/gns";

const action = (type: string, tag = "gnoswap"): TransactionAction => ({
  tag,
  realm: "gno.land/r/example",
  type,
  assets: [{ assetType: `${GNS}.GNS`, key: "amount", value: "1" }],
});

const transfer = { assetType: "grc20", tokenId: null, from: "g1a", to: "g1b", amount: { value: "1", denom: GNS } };

const summary = (types: string[], actions: TransactionAction[]) =>
  ({ types, actions, transfers: [transfer], netTransfers: [] }) as unknown as TransactionSummaryDetail;

const transferLines = (detail: TransactionSummaryDetail) =>
  getTransferSummaryLines(1, detail, hasRenderableActions(detail.actions));

describe("transfer summary with actions", () => {
  it.each([["Execute"], ["run"]])(
    "keeps the transfer summary when the only action has no renderer (summary type %s)",
    type => {
      const detail = summary([type], [action("someNewAction")]);

      expect(hasDisplayActions(detail.actions, detail.types)).toBe(false);
      expect(transferLines(detail)).toHaveLength(1);
    },
  );

  it("still hides the transfer summary for an undisplayed action that has a renderer (e.g. wugnot Withdraw)", () => {
    const detail = summary(["Withdraw"], [action("burn", "grc20")]);

    expect(hasDisplayActions(detail.actions, detail.types)).toBe(false);
    expect(transferLines(detail)).toEqual([]);
  });

  it("still hides the transfer summary when an action without a renderer comes with one that has", () => {
    const detail = summary(["run"], [action("someNewAction"), action("burn", "grc20")]);

    expect(transferLines(detail)).toEqual([]);
  });

  it("does not treat inherited object keys as renderers", () => {
    expect(hasRenderableActions([action("toString"), action("constructor")])).toBe(false);
  });
});
