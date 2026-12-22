import React from "react";
import BigNumber from "bignumber.js";

import { ActionAsset, TransactionAction } from "@/types/data-type";
import type { ActionRenderContext, ActionRenderer } from "./TransactionActionSummary";
import { Ref, TokenLink, TransferAddress, Verb, findAsset } from "./transfer-render";

// One-line summaries for GnoSwap limit/DCA order actions. Each action is one realm event and
// carries its raw integer values.

const nonZero = (asset: ActionAsset | undefined) => (asset && !BigNumber(asset.value).isZero() ? asset : undefined);

const OrderTitle = ({ title, order }: { title: string; order: ActionAsset }) => (
  <>
    <Verb>{title}</Verb>
    <Ref value={order.value} />
  </>
);

// Rounded down so a partial fill never reads as 100%.
function formatFillPercent(filled: BigNumber, total: BigNumber): string {
  const percent = filled.times(100).dividedBy(total).decimalPlaces(2, BigNumber.ROUND_DOWN);
  return percent.isZero() ? "<0.01%" : `${percent.toFixed()}%`;
}

const INTERVAL_UNITS = [
  ["d", 86400],
  ["h", 3600],
  ["m", 60],
  ["s", 1],
] as const;

function formatInterval(seconds: string): string {
  let rest = BigNumber(seconds);
  const parts: string[] = [];

  INTERVAL_UNITS.forEach(([unit, size]) => {
    const count = rest.dividedToIntegerBy(size);
    if (count.isZero()) return;
    parts.push(`${count.toFixed()}${unit}`);
    rest = rest.mod(size);
  });

  return parts.join(" ");
}

// "{inputToken}:{outputToken}:{interval}:{slotOffset}"
function parseGroupId(groupId: string) {
  const [inputToken, outputToken, interval] = groupId.split(":");
  return { inputToken, outputToken, interval };
}

function renderCreateLimitOrder(action: TransactionAction, ctx: ActionRenderContext): React.ReactNode | null {
  const order = findAsset(action.assets, "order");
  const making = findAsset(action.assets, "makingAmount");
  const taking = findAsset(action.assets, "takingAmount");
  const baseToken = findAsset(action.assets, "baseToken");
  if (!order || !making || !taking || !baseToken) return null;
  const side = baseToken.value === making.assetType ? "Sell" : "Buy";

  return (
    <>
      <OrderTitle title={`Created ${side} Limit Order`} order={order} />
      {ctx.amount(making)}
      <Verb>→</Verb>
      {ctx.amount(taking)}
    </>
  );
}

function renderFillLimitOrder(action: TransactionAction, ctx: ActionRenderContext): React.ReactNode | null {
  const order = findAsset(action.assets, "order");
  const amountIn = findAsset(action.assets, "amountIn");
  const userOutput = findAsset(action.assets, "userOutput");
  const filled = findAsset(action.assets, "filledInput");
  const remaining = findAsset(action.assets, "remainingInput");
  const refunded = findAsset(action.assets, "refundedInput");
  if (!order || !amountIn || !userOutput || !filled || !remaining || !refunded) return null;
  const partial = !!nonZero(remaining);
  // The contract derives remaining as making - filled - refunded, so the three add up to the order size.
  const makingAmount = BigNumber(filled.value).plus(remaining.value).plus(refunded.value);

  return (
    <>
      <OrderTitle title={partial ? "Partially filled Limit Order" : "Filled Limit Order"} order={order} />
      {ctx.amount(amountIn)}
      <Verb>→</Verb>
      {ctx.amount(userOutput)}
      {partial && <Verb>{`· ${formatFillPercent(BigNumber(filled.value), makingAmount)} filled`}</Verb>}
    </>
  );
}

function renderLimitRefund(title: string): ActionRenderer {
  return function limitRefund(action, ctx) {
    const order = findAsset(action.assets, "order");
    const refundIn = findAsset(action.assets, "refundIn");
    if (!order || !refundIn) return null;

    return (
      <>
        <OrderTitle title={title} order={order} />
        {ctx.amount(refundIn)}
        <Verb>refunded</Verb>
      </>
    );
  };
}

// refundAmount is what the skipped refund would have needed; nothing was transferred.
function renderInsufficientBalance(action: TransactionAction, ctx: ActionRenderContext): React.ReactNode | null {
  const order = findAsset(action.assets, "order");
  const refundAmount = findAsset(action.assets, "refundAmount");
  if (!order || !refundAmount) return null;

  return (
    <>
      <OrderTitle title="Skipped refund for Limit Order" order={order} />
      {ctx.amount(refundAmount)}
      <Verb>required, insufficient balance</Verb>
    </>
  );
}

function renderCreateDcaOrder(action: TransactionAction, ctx: ActionRenderContext): React.ReactNode | null {
  const order = findAsset(action.assets, "order");
  const deposit = findAsset(action.assets, "depositAmount");
  // Only its token is shown: the reference quote itself is not a result.
  const output = findAsset(action.assets, "referenceAmountOut");
  const executionCount = findAsset(action.assets, "executionCount");
  if (!order || !deposit || !output || !executionCount) return null;

  return (
    <>
      <OrderTitle title="Created DCA Order" order={order} />
      {ctx.amount(deposit)}
      <Verb>→</Verb>
      <TokenLink tokenKey={output.assetType} tokenInfosByTokenKey={ctx.tokenInfosByTokenKey} />
      <Verb>{`· ${executionCount.value} ${executionCount.value === "1" ? "execution" : "executions"}`}</Verb>
    </>
  );
}

function renderExecuteDcaGroup(action: TransactionAction, ctx: ActionRenderContext): React.ReactNode | null {
  const groupId = findAsset(action.assets, "groupId");
  const round = findAsset(action.assets, "round");
  const amountIn = findAsset(action.assets, "executedAmountIn");
  const amountOut = findAsset(action.assets, "executedAmountOut");
  if (!groupId || !round || !amountIn || !amountOut) return null;

  return (
    <>
      <Verb>{`Executed DCA Group (every ${formatInterval(parseGroupId(groupId.value).interval)}) Round`}</Verb>
      <Ref value={round.value} />
      {ctx.amount(amountIn)}
      <Verb>→</Verb>
      {ctx.amount(amountOut)}
      <Verb>accrued</Verb>
    </>
  );
}

function renderDcaCancel(title: string, paidLabel: string): ActionRenderer {
  return function dcaCancel(action, ctx) {
    const order = findAsset(action.assets, "order");
    if (!order) return null;
    const refunded = nonZero(findAsset(action.assets, "refundedAmount"));
    const claimed = nonZero(findAsset(action.assets, "claimedAmount"));

    return (
      <>
        <OrderTitle title={title} order={order} />
        {refunded && (
          <>
            {ctx.amount(refunded)}
            <Verb>refunded</Verb>
          </>
        )}
        {refunded && claimed && <Verb>+</Verb>}
        {claimed && (
          <>
            {ctx.amount(claimed)}
            <Verb>{paidLabel}</Verb>
          </>
        )}
      </>
    );
  };
}

function renderDcaPayout(title: string): ActionRenderer {
  return function dcaPayout(action, ctx) {
    const order = findAsset(action.assets, "order");
    const owner = findAsset(action.assets, "owner");
    if (!order || !owner) return null;
    const claimed = nonZero(findAsset(action.assets, "claimedAmount"));

    return (
      <>
        <OrderTitle title={title} order={order} />
        {claimed && (
          <>
            {ctx.amount(claimed)}
            <Verb>sent to</Verb>
            <TransferAddress address={owner.value} label={owner.label} labelType={owner.labelType} />
          </>
        )}
      </>
    );
  };
}

function renderClaimDcaGroupOrders(action: TransactionAction, ctx: ActionRenderContext): React.ReactNode | null {
  const groupId = findAsset(action.assets, "groupId");
  const orderCount = findAsset(action.assets, "claimedOrderCount");
  if (!groupId || !orderCount) return null;
  const { inputToken, outputToken, interval } = parseGroupId(groupId.value);

  return (
    <>
      <Verb>{nonZero(orderCount) ? "Claimed DCA Group" : "Processed DCA Group"}</Verb>
      <TokenLink tokenKey={inputToken} tokenInfosByTokenKey={ctx.tokenInfosByTokenKey} />
      <Verb>→</Verb>
      <TokenLink tokenKey={outputToken} tokenInfosByTokenKey={ctx.tokenInfosByTokenKey} />
      <Verb>{`(every ${formatInterval(interval)}) · ${orderCount.value} ${
        orderCount.value === "1" ? "order" : "orders"
      } paid/completed`}</Verb>
    </>
  );
}

function renderReleaseLogs(action: TransactionAction): React.ReactNode | null {
  const order = findAsset(action.assets, "order");
  if (!order) return null;

  return <OrderTitle title="Released execution logs for DCA Order" order={order} />;
}

function renderFeeCollection(title: string): ActionRenderer {
  return function feeCollection(action, ctx) {
    const forwardedAsset = findAsset(action.assets, "forwardedAmount");
    const pendingAsset = findAsset(action.assets, "pendingAmount");
    if (!forwardedAsset || !pendingAsset) return null;
    const forwarded = nonZero(forwardedAsset);
    const pending = nonZero(pendingAsset);

    return (
      <>
        <Verb>{title}</Verb>
        {forwarded && (
          <>
            {ctx.amount(forwarded)}
            <Verb>forwarded</Verb>
          </>
        )}
        {forwarded && pending && <Verb>·</Verb>}
        {pending && (
          <>
            {ctx.amount(pending)}
            <Verb>pending</Verb>
          </>
        )}
      </>
    );
  };
}

export const ORDER_ACTION_RENDERERS: Record<string, ActionRenderer> = {
  createLimitOrder: renderCreateLimitOrder,
  fillLimitOrder: renderFillLimitOrder,
  cancelLimitOrder: renderLimitRefund("Cancelled Limit Order"),
  expireLimitOrder: renderLimitRefund("Expired Limit Order"),
  cleanupLimitOrderInsufficientBalance: renderInsufficientBalance,
  collectLimitExecutionFee: renderFeeCollection("Forwarded Limit execution fees"),
  createDcaOrder: renderCreateDcaOrder,
  executeDcaGroup: renderExecuteDcaGroup,
  cancelDcaOrder: renderDcaCancel("Cancelled DCA Order", "paid"),
  forceCancelDcaOrder: renderDcaCancel("Force-cancelled DCA Order", "paid to owner"),
  claimDcaOrder: renderDcaPayout("Claimed DCA Order"),
  claimDcaGroupOrders: renderClaimDcaGroupOrders,
  releaseDcaExecutionLogs: renderReleaseLogs,
  collectDcaExecutionFee: renderFeeCollection("Forwarded DCA execution fees"),
};

export function isOrderAction(action: TransactionAction): boolean {
  return Object.prototype.hasOwnProperty.call(ORDER_ACTION_RENDERERS, action.type);
}
