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
import { GovernanceHaltSchedule, GovernanceProposalDetail } from "@/models/api/governance";
import Badge from "@/components/ui/badge";
import { Field } from "@/components/ui/detail-field";
import { DateDiffText, DetailsContainer } from "@/components/ui/detail-page-common-styles";
import Text from "@/components/ui/text";
import { TxHashCopy } from "@/components/view/datatable/item/tx-hash-copy";
import {
  getGovernanceLabel,
  GovernanceAccountView,
  ProposalStatusBadge,
  TierBadge,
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
  /** When the height was read (ms epoch); the estimate counts from here. */
  observedAt: number;
}

const HaltValue = ({ schedule, blockStats }: { schedule: GovernanceHaltSchedule; blockStats?: HaltBlockStats }) => {
  const { getUrlWithNetwork } = useNetwork();
  const { haltHeight } = schedule;
  if (haltHeight === 0) return <>Halt cancelled</>;
  if (schedule.superseded) return <>Superseded by a later halt</>;

  const block = formatGovernanceNumber(haltHeight);
  if (blockStats && haltHeight <= blockStats.height) {
    return (
      <>
        Halted at block <Link href={getUrlWithNetwork(`/block/${haltHeight}`)}>{block}</Link>
      </>
    );
  }
  const estimate = blockStats
    ? estimateBlockTime({
        targetHeight: haltHeight,
        currentHeight: blockStats.height,
        avgBlockTime: blockStats.avgBlockTime,
        observedAt: blockStats.observedAt,
      })
    : null;
  return (
    <>
      Block {block} ·{" "}
      {estimate ? (
        <>
          ≈ {getLocalDateString(estimate.date.toISOString())}
          <DateDiffText>{formatTimeUntil(estimate.remainingMs)}</DateDiffText>
        </>
      ) : (
        "-"
      )}
    </>
  );
};

interface ProposalDetailProps {
  proposal: GovernanceProposalDetail;
  /** Latest block stats used to estimate the halt time; omitted while unavailable. */
  blockStats?: HaltBlockStats;
}

const ProposalDetail = ({ proposal, blockStats }: ProposalDetailProps) => {
  const { getUrlWithNetwork, gnoWebUrl } = useNetwork();
  const { createdTx, turnout, haltSchedule } = proposal;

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
            <MemberValue>
              <GovernanceAccountView account={{ address: proposal.newMember.address, nameTag: null }} addressOnly />
              <TierBadge tier={proposal.newMember.tier} />
            </MemberValue>
          </Badge>
        </Field>
      )}
      <Field label="Created Tx">
        <Badge>{createdTx?.hash ? <TxHashCopy txHash={createdTx.hash} ellipsis={false} /> : "-"}</Badge>
      </Field>
      <Field label="Block">
        <Badge>
          {createdTx?.height != null ? (
            <Link href={getUrlWithNetwork(`/block/${createdTx.height}`)}>
              {formatGovernanceNumber(createdTx.height)}
            </Link>
          ) : (
            "-"
          )}
        </Badge>
      </Field>
      <Field label="Timestamp">
        <Badge>
          {createdTx?.time ? (
            <>
              {getLocalDateString(createdTx.time)}
              <DateDiffText>{getDateDiff(createdTx.time)}</DateDiffText>
            </>
          ) : (
            "-"
          )}
        </Badge>
      </Field>
      {haltSchedule && (
        <Field label="Halt">
          <Badge>
            <HaltValue schedule={haltSchedule} blockStats={blockStats} />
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

const MemberValue = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
`;

const VoteValue = styled.div`
  width: 100%;
  max-width: 420px;
  padding: 10px 16px;
  border-radius: 4px;
  background-color: ${({ theme }) => theme.colors.surface};
`;
