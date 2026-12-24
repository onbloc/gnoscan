import React from "react";
import BigNumber from "bignumber.js";

import { useNetwork } from "@/common/hooks/use-network";
import { toDisplayHash } from "@/common/utils/transaction.utility";
import Text from "@/components/ui/text";
import { TransactionContractModel } from "@/repositories/api/transaction/response";
import { ActionAsset, TransactionAction } from "@/types/data-type";
import type { ActionRenderContext, ActionRenderer } from "./TransactionActionSummary";
import {
  Ref,
  SUMMARY_FONT_WEIGHT,
  SUMMARY_LINE_HEIGHT,
  TokenLink,
  TransferAddress,
  Verb,
  findAsset,
  getTokenSymbol,
  joinAmounts,
} from "./transfer-render";

// One-line summaries for GnoSwap limit/DCA order actions. Each action is one realm event and
// carries its raw integer values; summarizeOrderActions merges those that read as one line.

const nonZero = (asset: ActionAsset | undefined) => (asset && !BigNumber(asset.value).isZero() ? asset : undefined);

const OrderTitle = ({ title, order }: { title: string; order: ActionAsset }) => {
  const { getUrlWithNetwork } = useNetwork();
  const href = order.createdTxHash
    ? getUrlWithNetwork(`/transactions/details?txhash=${toDisplayHash(order.createdTxHash)}`)
    : undefined;

  return (
    <>
      <Verb>{title}</Verb>
      <Ref value={order.value} href={href} internal />
    </>
  );
};

// Rounded down so a partial fill never reads as 100%. Integer division: dividedBy would round
// to BigNumber's decimal places first and could carry into the shown digits.
function formatFillPercent(filled: BigNumber, total: BigNumber): string {
  const percent = filled.times(10000).dividedToIntegerBy(total).shiftedBy(-2);
  return percent.isZero() ? "<0.01%" : `${percent.toFixed()}%`;
}

// "{inputToken}:{outputToken}:{interval}:{slotOffset}", with the token paths shortened to symbols.
const GroupId = ({ value, ctx }: { value: string; ctx: ActionRenderContext }) => {
  const [inputToken, outputToken, ...schedule] = value.split(":");
  const symbols = [inputToken, outputToken].map(token => getTokenSymbol(token, ctx.tokenInfosByTokenKey));

  return (
    <Text type="p2" color="primary" fontWeight={SUMMARY_FONT_WEIGHT} style={SUMMARY_LINE_HEIGHT} title={value}>
      {[...symbols, ...schedule].join(":")}
    </Text>
  );
};

// Sums amount assets per token, since different tokens can't be added up.
function sumByToken(assets: ActionAsset[], key: string): ActionAsset[] {
  const totals = new Map<string, BigNumber>();
  assets.forEach(({ assetType, value }) => {
    totals.set(assetType, (totals.get(assetType) ?? BigNumber(0)).plus(value));
  });
  return Array.from(totals, ([assetType, total]) => ({ assetType, key, value: total.toFixed() }));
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
      <OrderTitle title={partial ? "Partially Filled Limit Order" : "Filled Limit Order"} order={order} />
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

function renderExpiredCleanup(action: TransactionAction, ctx: ActionRenderContext): React.ReactNode | null {
  const orderCount = findAsset(action.assets, "orderCount");
  const refunds = action.assets.filter(asset => asset.key === "refundIn");
  if (!orderCount) return null;

  return (
    <>
      <Verb>{`Cleaned up ${orderCount.value} expired Limit ${orderCount.value === "1" ? "order" : "orders"}`}</Verb>
      {refunds.length > 0 && (
        <>
          <Verb>·</Verb>
          {joinAmounts(refunds, ctx.amount)}
          <Verb>refunded to order owners</Verb>
        </>
      )}
    </>
  );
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
      <Verb>Executed DCA Group</Verb>
      <GroupId value={groupId.value} ctx={ctx} />
      <Verb>· Round</Verb>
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
  const distributed = nonZero(findAsset(action.assets, "distributedAmount"));
  // A claim that paid nothing may still have released logs, whose own lines a merge drops.
  const releasedLogs = nonZero(orderCount) ? undefined : nonZero(findAsset(action.assets, "releasedExecutionLogCount"));

  return (
    <>
      <Verb>{nonZero(orderCount) ? "Claimed DCA Group" : "Processed DCA Group"}</Verb>
      <GroupId value={groupId.value} ctx={ctx} />
      <Verb>{`· ${orderCount.value} ${orderCount.value === "1" ? "order" : "orders"} paid/completed`}</Verb>
      {distributed && (
        <>
          <Verb>·</Verb>
          {ctx.amount(distributed)}
          <Verb>distributed</Verb>
        </>
      )}
      {releasedLogs && (
        <Verb>{`· ${releasedLogs.value} execution ${releasedLogs.value === "1" ? "log" : "logs"} released`}</Verb>
      )}
    </>
  );
}

function renderReleaseLogs(action: TransactionAction): React.ReactNode | null {
  const order = findAsset(action.assets, "order");
  if (!order) return null;

  return <OrderTitle title="Released execution logs for DCA Order" order={order} />;
}

function renderFeeCollection(realmName: string): ActionRenderer {
  return function feeCollection(action, ctx) {
    const forwardedAsset = findAsset(action.assets, "forwardedAmount");
    const pendingAsset = findAsset(action.assets, "pendingAmount");
    if (!forwardedAsset || !pendingAsset) return null;
    const forwarded = nonZero(forwardedAsset);
    const pending = nonZero(pendingAsset);
    const fees = `${realmName} execution fees`;
    const title = forwarded ? `Forwarded pending ${fees}` : fees;

    return (
      <>
        {/* Nothing is forwarded while the protocol fee realm rejects the fee. */}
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
  cleanupExpiredLimitOrders: renderExpiredCleanup,
  cleanupLimitOrderInsufficientBalance: renderInsufficientBalance,
  collectLimitExecutionFee: renderFeeCollection("Limit"),
  createDcaOrder: renderCreateDcaOrder,
  executeDcaGroup: renderExecuteDcaGroup,
  cancelDcaOrder: renderDcaCancel("Cancelled DCA Order", "paid"),
  forceCancelDcaOrder: renderDcaCancel("Force-cancelled DCA Order", "paid to owner"),
  claimDcaOrder: renderDcaPayout("Claimed DCA Order"),
  completeDcaOrder: renderDcaPayout("Completed DCA Order"),
  claimDcaGroupOrders: renderClaimDcaGroupOrders,
  releaseDcaExecutionLogs: renderReleaseLogs,
  collectDcaExecutionFee: renderFeeCollection("DCA"),
};

export function isOrderAction(action: TransactionAction): boolean {
  return Object.prototype.hasOwnProperty.call(ORDER_ACTION_RENDERERS, action.type);
}

const DCA_ORDER_REALM = "gno.land/r/gnoswap/order/dca";
const LIMIT_ORDER_REALM = "gno.land/r/gnoswap/order/limit";

// Actions carry no call id. Their events can only be attributed when every message of the tx calls
// one of `functions` on the order realm itself: any other call could emit them from inside.
function isOnlyCalling(messages: TransactionContractModel[], realm: string, ...functions: string[]): boolean {
  return (
    messages.length > 0 && messages.every(message => message.pkgPath === realm && functions.includes(message.funcType))
  );
}

const getGroupId = (action: TransactionAction) => findAsset(action.assets, "groupId")?.value;

// Folds the payouts and log releases of a group claim into its line.
function mergeGroupClaims(actions: TransactionAction[], messages: TransactionContractModel[]): TransactionAction[] {
  if (!isOnlyCalling(messages, DCA_ORDER_REALM, "ClaimGroupOrders")) return actions;

  const groupIds = actions.filter(action => action.type === "claimDcaGroupOrders").map(getGroupId);
  // Two claims of one group can't split its payouts between them.
  const mergeable = new Set(groupIds.filter(id => groupIds.indexOf(id) === groupIds.lastIndexOf(id)));
  if (mergeable.size === 0) return actions;

  return actions.flatMap(action => {
    const groupId = getGroupId(action);
    if (!mergeable.has(groupId)) return [action];
    if (action.type === "claimDcaOrder" || action.type === "releaseDcaExecutionLogs") return [];
    if (action.type !== "claimDcaGroupOrders") return [action];

    const payouts = actions
      .filter(other => other.type === "claimDcaOrder" && getGroupId(other) === groupId)
      .flatMap(other => findAsset(other.assets, "claimedAmount") ?? []);

    return [{ ...action, assets: [...action.assets, ...sumByToken(payouts, "distributedAmount")] }];
  });
}

// A CancelOrder on a fully executed order emits the claim event, not a cancel.
function markCompletedOrders(actions: TransactionAction[], messages: TransactionContractModel[]): TransactionAction[] {
  const cancelled = isOnlyCalling(messages, DCA_ORDER_REALM, "CancelOrder");

  return actions.map(action => {
    if (action.type !== "claimDcaOrder" || findAsset(action.assets, "status")?.value !== "COMPLETED") return action;
    if (!cancelled && nonZero(findAsset(action.assets, "claimedAmount"))) return action;

    return { ...action, type: "completeDcaOrder" };
  });
}

// A CancelOrder on an expired order emits the same event as a cleanup.
function mergeExpiredCleanup(actions: TransactionAction[], messages: TransactionContractModel[]): TransactionAction[] {
  // Several cleanups stay per order, since one line can't keep them apart.
  if (messages.length !== 1) return actions;
  if (!isOnlyCalling(messages, LIMIT_ORDER_REALM, "CleanupExpiredOrders", "CleanupExpiredOrdersByIDs")) return actions;

  const expired = actions.filter(action => action.type === "expireLimitOrder");
  if (expired.length === 0) return actions;

  // A cleanup by ids reads as a count only.
  const byIds = messages[0].funcType === "CleanupExpiredOrdersByIDs";
  const refunds = byIds ? [] : expired.flatMap(action => findAsset(action.assets, "refundIn") ?? []);

  const cleanup: TransactionAction = {
    ...expired[0],
    type: "cleanupExpiredLimitOrders",
    assets: [
      { assetType: "gnoswap-limit-order", key: "orderCount", value: String(expired.length) },
      ...sumByToken(refunds, "refundIn"),
    ],
  };

  return actions.flatMap(action => {
    if (action === expired[0]) return [cleanup];
    return action.type === "expireLimitOrder" ? [] : [action];
  });
}

// Fee forwarding and log release are side effects of another order action; each names it by this
// asset. A direct fee collection has no groupId (Limit: order "0"), so it never matches one.
const SIDE_EFFECT_CAUSE_KEYS: Record<string, string> = {
  collectLimitExecutionFee: "order",
  collectDcaExecutionFee: "groupId",
  releaseDcaExecutionLogs: "order",
};

// A side effect only gets its own line when the action that caused it isn't shown.
function hideSideEffects(actions: TransactionAction[]): TransactionAction[] {
  const mainActions = actions.filter(action => isOrderAction(action) && !SIDE_EFFECT_CAUSE_KEYS[action.type]);

  return actions.filter(action => {
    const key = SIDE_EFFECT_CAUSE_KEYS[action.type];
    if (!key) return true;

    const cause = findAsset(action.assets, key)?.value;
    return !cause || !mainActions.some(m => m.realm === action.realm && findAsset(m.assets, key)?.value === cause);
  });
}

const ORDER_CREATE_TYPES = ["createLimitOrder", "createDcaOrder"];

// An order created by this tx would link to the page being viewed.
function dropSelfLinks(actions: TransactionAction[]): TransactionAction[] {
  const ownHashes = new Set(
    actions
      .filter(action => ORDER_CREATE_TYPES.includes(action.type))
      .flatMap(action => findAsset(action.assets, "order")?.createdTxHash ?? []),
  );
  if (ownHashes.size === 0) return actions;

  return actions.map(action => ({
    ...action,
    assets: action.assets.map(asset =>
      asset.createdTxHash && ownHashes.has(asset.createdTxHash) ? { ...asset, createdTxHash: undefined } : asset,
    ),
  }));
}

// `messages` must hold every message of the tx, or be empty.
export function summarizeOrderActions(
  actions: TransactionAction[],
  messages: TransactionContractModel[] = [],
): TransactionAction[] {
  if (!actions.some(isOrderAction)) return actions;

  const merged = mergeExpiredCleanup(markCompletedOrders(mergeGroupClaims(actions, messages), messages), messages);
  return dropSelfLinks(hideSideEffects(merged));
}
