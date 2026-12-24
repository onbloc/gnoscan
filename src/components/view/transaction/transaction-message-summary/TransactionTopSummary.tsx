import React from "react";
import styled from "styled-components";

import { TransactionContractModel } from "@/repositories/api/transaction/response";
import { TransactionSummaryDetail } from "@/types/data-type";
import CommonMessageSummary from "./CommonMessageSummary";
import TransactionActionSummary, { hasDisplayActions, hasRenderableActions } from "./TransactionActionSummary";
import TransactionMessageSummary from "./TransactionMessageSummary";
import TransferSummaryLine from "./TransferSummaryLine";
import { getTransferSummaryLines } from "./transfer-render";

type TransactionTopSummaryCase = "custom" | "common-summary" | "common-message" | "none";

interface Props {
  txHash: string;
  messages: TransactionContractModel[];
  numOfMessage: number;
  summary?: TransactionSummaryDetail | null;
}

const TransactionTopSummary = ({ txHash, messages, numOfMessage, summary }: Props) => {
  const actions = summary?.actions ?? [];
  const positionOwnerAddress = getSharedSummaryCaller(messages);
  const transferSummaryLines = getTransferSummaryLines(numOfMessage, summary, hasRenderableActions(actions));
  const summaryCase = getTransactionTopSummaryCase({
    hasCustomSummary: hasDisplayActions(actions, summary?.types),
    hasTransferSummary: transferSummaryLines.length > 0,
    hasMessages: messages.length > 0,
  });

  switch (summaryCase) {
    case "custom":
      return (
        <SummaryCard>
          <TransactionActionSummary
            actions={actions}
            txHash={txHash}
            types={summary?.types}
            positionOwnerAddress={positionOwnerAddress}
            messages={messages.length === numOfMessage ? messages : undefined}
            embedded
          />
          {summary && <TransactionMessageSummary summary={summary} embedded />}
        </SummaryCard>
      );
    case "common-summary":
      return (
        <SummaryCard>
          <TransferSummaryLine transfers={transferSummaryLines} embedded />
          {summary && <TransactionMessageSummary summary={summary} embedded />}
        </SummaryCard>
      );
    case "common-message":
      return (
        <SummaryCard>
          <CommonMessageSummary messages={messages} embedded />
          {summary && <TransactionMessageSummary summary={summary} embedded />}
        </SummaryCard>
      );
    case "none":
      return summary ? <TransactionMessageSummary summary={summary} /> : null;
    default:
      return null;
  }
};

function getTransactionTopSummaryCase({
  hasCustomSummary,
  hasTransferSummary,
  hasMessages,
}: {
  hasCustomSummary: boolean;
  hasTransferSummary: boolean;
  hasMessages: boolean;
}): TransactionTopSummaryCase {
  // Transfer lines are only produced when no action has a renderer, so this never overrides a renderer-backed action summary.
  if (hasTransferSummary) return "common-summary";
  if (hasCustomSummary) return "custom";
  if (hasMessages) return "common-message";
  return "none";
}

function getSharedSummaryCaller(messages: TransactionContractModel[]): string {
  const callers = new Set(messages.map(getSummaryCaller).filter(Boolean));
  return callers.size === 1 ? Array.from(callers)[0] : "";
}

function getSummaryCaller(message: TransactionContractModel): string {
  return message.caller || message.from || message.creator || "";
}

const SummaryCard = styled.div`
  width: 100%;
  margin-top: 8px;
  margin-bottom: 8px;
  padding: 24px;
  background-color: ${({ theme }) => theme.colors.surface};
  border-radius: 16px;
`;

export default TransactionTopSummary;
