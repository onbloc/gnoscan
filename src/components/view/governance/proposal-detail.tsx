import React from "react";
import Link from "next/link";
import styled from "styled-components";

import { useNetwork } from "@/common/hooks/use-network";
import { getDateDiff, getLocalDateString } from "@/common/utils/date-util";
import {
  decodeGovernanceTitle,
  estimateBlockTime,
  formatGovernanceNumber,
  formatTimeUntil,
} from "@/common/utils/governance-util";
import { media } from "@/common/values/ui.constant";
import { GovernanceHaltSchedule, GovernanceProposalDetail, GovernanceTx } from "@/models/api/governance";
import Badge from "@/components/ui/badge";
import { Field } from "@/components/ui/detail-field";
import { DateDiffText, DetailsContainer } from "@/components/ui/detail-page-common-styles";
import Text from "@/components/ui/text";
import { TxHashCopy } from "@/components/view/datatable/item/tx-hash-copy";
import {
  getGovernanceLabel,
  GovernanceAccountView,
  ProposalStatusBadge,
  TxHashCell,
  VoteBreakdown,
} from "./governance-common";
import ProposalMarkdown from "./proposal-markdown";

const TYPE_LABELS: Record<GovernanceProposalDetail["type"], string> = {
  VALIDATOR_SET: "Validator set",
  PARAMETER: "Parameter",
  MEMBER_CHANGE: "Member change",
  OTHER: "Other",
};

export interface HaltBlockStats {
  height: number;
  avgBlockTime: string;
  /** Timestamp (ms epoch) of the block at `height`; the estimate counts from here. Absent until loaded. */
  blockTime?: number;
}

/** A value after the block link, set off by the same divider the "time ago" text uses. */
const AfterBlock = styled(DateDiffText)`
  color: inherit;
`;

/** Keeps "Block N" whole; on mobile the block takes its own line and the time follows below it. */
const BlockTimeRow = styled.span`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  min-width: 0;

  .block {
    white-space: nowrap;
  }

  ${media.MOBILE} {
    row-gap: 4px;

    /* Block, time and time ago each take a line, so no divider is left at the start of a wrapped line. */
    > * {
      flex: 1 0 100%;
      padding-left: 0;
      &:after {
        display: none;
      }
    }
  }
`;

const TxBlockTime = ({ tx }: { tx: Pick<GovernanceTx, "height" | "time"> | null }) => {
  const { getUrlWithNetwork } = useNetwork();
  if (!tx || (tx.height == null && !tx.time)) return <>-</>;
  const time = tx.time ? getLocalDateString(tx.time) : null;
  return (
    <BlockTimeRow>
      {tx.height != null && (
        <Link className="block" href={getUrlWithNetwork(`/block/${tx.height}`)}>
          Block {formatGovernanceNumber(tx.height)}
        </Link>
      )}
      {tx.time && (
        <>
          {tx.height != null ? <AfterBlock>{time}</AfterBlock> : time}
          <DateDiffText>{getDateDiff(tx.time)}</DateDiffText>
        </>
      )}
    </BlockTimeRow>
  );
};

interface HaltValueProps {
  schedule: GovernanceHaltSchedule;
  blockStats?: HaltBlockStats;
  /** Timestamp of the halt block once the chain has reached it. */
  haltBlockTime?: string | null;
}

const HaltValue = ({ schedule, blockStats, haltBlockTime }: HaltValueProps) => {
  const { haltHeight } = schedule;
  const reached = !!blockStats && haltHeight <= blockStats.height;
  const [, setTick] = React.useState(0);
  const estimate =
    haltHeight === 0 || schedule.superseded || reached || blockStats?.blockTime === undefined
      ? null
      : estimateBlockTime({
          targetHeight: haltHeight,
          currentHeight: blockStats.height,
          avgBlockTime: blockStats.avgBlockTime,
          blockTime: blockStats.blockTime,
          now: Date.now(),
        });
  const remainingMs = estimate?.remainingMs;
  // Re-render at each countdown minute boundary and at expiry, since the stats may not change meanwhile.
  React.useEffect(() => {
    if (remainingMs === undefined) return;
    const timer = setTimeout(() => setTick(tick => tick + 1), (remainingMs % 60_000) + 1);
    return () => clearTimeout(timer);
  }, [remainingMs]);

  if (haltHeight === 0) return <>Halt cancelled</>;
  if (schedule.superseded) return <>Superseded by a later halt</>;
  if (reached) return <TxBlockTime tx={{ height: haltHeight, time: haltBlockTime ?? null }} />;

  const block = formatGovernanceNumber(haltHeight);
  return (
    <BlockTimeRow>
      <span className="block">Block {block}</span>
      {estimate ? (
        <>
          <AfterBlock>≈ {getLocalDateString(estimate.date.toISOString())}</AfterBlock>
          <DateDiffText>{formatTimeUntil(estimate.remainingMs)}</DateDiffText>
        </>
      ) : (
        <AfterBlock>-</AfterBlock>
      )}
    </BlockTimeRow>
  );
};

interface ProposalDetailProps {
  proposal: GovernanceProposalDetail;
  /** Latest block stats used to estimate the halt time; omitted while unavailable. */
  blockStats?: HaltBlockStats;
  /** Timestamp of the halt block once the chain has reached it. */
  haltBlockTime?: string | null;
}

const TxHashValue = ({ tx }: { tx: GovernanceTx | null }) =>
  tx?.hash ? (
    <TxHashCell>
      <TxHashCopy txHash={tx.hash} ellipsis={false} />
    </TxHashCell>
  ) : (
    <>-</>
  );

const ProposalDetail = ({ proposal, blockStats, haltBlockTime }: ProposalDetailProps) => {
  const { gnoWebUrl } = useNetwork();
  const { createdTx, executedTx, turnout, haltSchedule } = proposal;

  return (
    <Rows>
      <Text type="h6" desktopType="h4" color="primary" margin="0 0 16px 0">
        Summary
      </Text>
      <Field label="Title">
        <Badge>{decodeGovernanceTitle(proposal.title)}</Badge>
      </Field>
      <Field label="Type">
        <Badge>{getGovernanceLabel(TYPE_LABELS, proposal.type)}</Badge>
      </Field>
      <Field label="Status">
        <ProposalStatusBadge status={proposal.status} />
      </Field>
      <Field label="Proposer">
        <Badge>
          <GovernanceAccountView account={proposal.proposer} showNameTagPrefix={false} />
        </Badge>
      </Field>
      {proposal.newMember != null && (
        <Field label="New Member">
          <Badge>
            <GovernanceAccountView account={{ address: proposal.newMember.address, nameTag: null }} addressOnly />
          </Badge>
        </Field>
      )}
      <Field label="Created at">
        <Badge>
          <TxBlockTime tx={createdTx} />
        </Badge>
      </Field>
      <Field label="Tx Hash">
        <Badge>
          <TxHashValue tx={createdTx} />
        </Badge>
      </Field>
      <Field label={proposal.status === "REJECTED" ? "Closed at" : "Executed at"}>
        <Badge>
          <TxBlockTime tx={executedTx} />
        </Badge>
      </Field>
      <Field label={proposal.status === "REJECTED" ? "Closed Tx Hash" : "Executed Tx Hash"}>
        <Badge>
          <TxHashValue tx={executedTx} />
        </Badge>
      </Field>
      {haltSchedule && (
        <Field label="Halt at">
          <Badge>
            <HaltValue schedule={haltSchedule} blockStats={blockStats} haltBlockTime={haltBlockTime} />
          </Badge>
        </Field>
      )}
      <Field label="Votes">
        <VoteValue>
          <VoteBreakdown votes={proposal.votes} status={proposal.status} />
        </VoteValue>
      </Field>
      <Field label="Turnout">
        <Badge>
          <span>
            {formatGovernanceNumber(turnout.castMembers)}
            {turnout.eligibleMembers == null
              ? " members (eligible members unknown)"
              : ` / ${formatGovernanceNumber(turnout.eligibleMembers)} members`}
            {turnout.castPowerPercent != null &&
              ` · ${formatGovernanceNumber(turnout.castPowerPercent)}% of voting power`}
          </span>
        </Badge>
      </Field>
      <Field label="Description" className="top-aligned">
        <Badge className="description-value">
          <ProposalMarkdown description={proposal.description} gnoWebUrl={gnoWebUrl} />
        </Badge>
      </Field>
    </Rows>
  );
};

export default ProposalDetail;

const Rows = styled(DetailsContainer)`
  min-width: 0;

  dd {
    min-width: 0;
  }
  a {
    color: ${({ theme }) => theme.colors.blue};
  }
  .path-copy-tooltip .svg-icon {
    stroke: ${({ theme }) => theme.colors.primary};
  }
  .badge {
    height: auto;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .description-value {
    max-width: 100%;
    width: 100%;
    justify-content: flex-start;
  }
`;

const VoteValue = styled.div`
  width: 100%;
  max-width: 420px;
  padding: 10px 16px;
  border-radius: 4px;
  background-color: ${({ theme }) => theme.colors.surface};
`;
