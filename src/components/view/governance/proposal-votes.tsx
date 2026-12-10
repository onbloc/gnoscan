import React from "react";
import dayjs from "dayjs";
import styled from "styled-components";
import { media } from "@/common/values/ui.constant";
import { mobileTableHeaderFontCss } from "@/styles/css/table-header";

import {
  findTabByHash,
  holdElementInView,
  markHoldHandled,
  toTabHash,
  writeTabHash,
} from "@/common/hooks/detail-tabs/tab-hash";
import { formatGovernanceNumber } from "@/common/utils/governance-util";
import { GovernanceVote } from "@/models/api/governance";
import { DetailsContainer } from "@/components/ui/detail-page-common-styles";
import Text from "@/components/ui/text";
import { TxHashCopy } from "@/components/view/datatable/item/tx-hash-copy";
import TableSkeleton from "@/components/view/common/table-skeleton/TableSkeleton";
import { ListPagination, ListPaginationProps } from "@/components/view/common/list-pagination/ListPagination";
import { GovernanceAccountView, TierBadge, TxHashCell, VoteChoiceBadge } from "./governance-common";

interface ProposalVotesProps {
  votes: GovernanceVote[];
  totalCount?: number;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  pagination: ListPaginationProps;
}

const formatVoteTime = (vote: GovernanceVote) => {
  if (!vote.txHash || !vote.votedAt) return "-";
  const date = dayjs(vote.votedAt);
  return date.isValid() ? date.format("YYYY-MM-DD HH:mm:ss") : "-";
};

const VOTES_TAB = "Votes";
const VOTES_HOLD_SCOPE = "governance-votes-tab";

const ProposalVotes = ({ votes, totalCount, isLoading, isError, onRetry, pagination }: ProposalVotesProps) => {
  const tabAreaRef = React.useRef<HTMLDivElement>(null);
  // A "#votes" deep link lands on the tab, not the page top, and stays there while the page above loads.
  React.useEffect(() => {
    const { pathname, search, hash } = window.location;
    if (!tabAreaRef.current || !findTabByHash(hash, [VOTES_TAB])) return;
    return holdElementInView(tabAreaRef.current, null, VOTES_HOLD_SCOPE, `${pathname}${search}${hash}`);
  }, []);

  return (
    <VotesSection>
      {/* The hash id lets native fragment navigation reach the tab when "#votes" opens on an already-mounted page. */}
      <div className="tab-area" role="tablist" aria-label="Proposal details" ref={tabAreaRef} id={toTabHash(VOTES_TAB)}>
        <button
          type="button"
          className="tab-item"
          role="tab"
          id="proposal-votes-tab"
          aria-selected="true"
          aria-controls="proposal-votes-panel"
          onClick={() => markHoldHandled(VOTES_HOLD_SCOPE, writeTabHash(VOTES_TAB))}
        >
          <Text type="h6" desktopType="h4" color="primary">
            Votes
          </Text>
          {totalCount !== undefined && (
            <div className="badge">
              <Text type="p4" color="primary">
                {formatGovernanceNumber(totalCount)}
              </Text>
            </div>
          )}
        </button>
      </div>
      <div role="tabpanel" id="proposal-votes-panel" aria-labelledby="proposal-votes-tab" className="votes-panel">
        {isError ? (
          <Message role="alert">
            Unable to load votes.{" "}
            <button type="button" onClick={onRetry}>
              Try again
            </button>
          </Message>
        ) : isLoading ? (
          <TableSkeleton />
        ) : votes.length === 0 ? (
          <Message>No votes yet</Message>
        ) : (
          <TableViewport tabIndex={0} role="region" aria-label="Votes table">
            <VotesTable aria-label="Proposal votes">
              <colgroup>
                <col style={{ width: "20%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "23%" }} />
                <col style={{ width: "22%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">Voter</th>
                  <th scope="col">Tier</th>
                  <th scope="col">Vote</th>
                  <th scope="col">Voting Power</th>
                  <th scope="col">Tx Hash</th>
                  <th scope="col">Time</th>
                </tr>
              </thead>
              <tbody>
                {votes.map((vote, index) => (
                  <tr key={`${vote.voter.address ?? vote.voter.nameTag ?? "unknown"}:${index}`}>
                    <td>
                      <GovernanceAccountView account={vote.voter} copyAddress showNameTagPrefix={false} />
                    </td>
                    <td>
                      <TierBadge tier={vote.tier} />
                    </td>
                    <td>
                      <VoteChoiceBadge choice={vote.choice} />
                    </td>
                    <td>{formatGovernanceNumber(vote.power)}</td>
                    <td>
                      {vote.txHash ? (
                        <TxHashCell>
                          <TxHashCopy txHash={vote.txHash} />
                        </TxHashCell>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td>{formatVoteTime(vote)}</td>
                  </tr>
                ))}
              </tbody>
            </VotesTable>
          </TableViewport>
        )}
        {!isLoading && <ListPagination {...pagination} />}
      </div>
    </VotesSection>
  );
};

export default ProposalVotes;

const VotesSection = styled(DetailsContainer)`
  gap: 16px;
  a {
    color: ${({ theme }) => theme.colors.blue};
  }
  .path-copy-tooltip .svg-icon {
    stroke: ${({ theme }) => theme.colors.primary};
  }
  .votes-panel {
    width: 100%;
  }
`;

const TableViewport = styled.div`
  width: 100%;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;

const VotesTable = styled.table`
  width: 100%;
  min-width: 1000px;
  table-layout: fixed;
  border-collapse: collapse;
  color: ${({ theme }) => theme.colors.primary};
  ${({ theme }) => theme.fonts.p4};

  th,
  td {
    padding: var(--cell-y) var(--cell-x);
    text-align: left;
    vertical-align: middle;
    overflow-wrap: anywhere;
    border-bottom: 1px solid ${({ theme }) => theme.colors.dimmed50};
  }
  th {
    color: ${({ theme }) => theme.colors.tertiary};
    font-weight: 400;
    ${mobileTableHeaderFontCss};
  }
  th:last-child,
  td:last-child {
    white-space: nowrap;
  }

  // Below desktop the columns fit their content instead of the fixed layout, and a table wider than its card cuts long cells at 240px.
  ${media.NOT_DESKTOP} {
    min-width: 0;
    table-layout: auto;

    col {
      width: auto !important;
    }

    th,
    td {
      max-width: 240px;
      white-space: nowrap;
    }
  }
`;

const Message = styled.div`
  width: 100%;
  padding: 24px 0;
  text-align: center;
  color: ${({ theme }) => theme.colors.tertiary};
  button {
    color: ${({ theme }) => theme.colors.blue};
  }
`;
