export interface GovernanceAccount {
  address: string | null;
  nameTag: string | null;
}

export interface GovernanceVoteTally {
  percent: number | null;
  count: number;
  power: number;
}

export interface GovernanceVotes {
  yes: GovernanceVoteTally;
  no: GovernanceVoteTally;
  abstain: GovernanceVoteTally;
}

export type GovernanceStatus = "ACTIVE" | "ACCEPTED" | "REJECTED";

export interface GovernanceProposal {
  id: number;
  title: string;
  type: "VALIDATOR_SET" | "PARAMETER" | "MEMBER_CHANGE" | "OTHER";
  status: GovernanceStatus;
  proposer: GovernanceAccount;
  votes: GovernanceVotes;
}

export interface GovernanceSummary {
  syncedAt: string | null;
  proposals: { total: number; active: number; accepted: number; rejected: number };
  members: {
    total: number;
    totalPower: number;
    tiers: { tier: string; count: number; power: number; powerShare: number }[];
  };
}

export interface GovernanceTx {
  hash: string;
  height: number | null;
  time: string | null;
}

export interface GovernanceHaltSchedule {
  haltHeight: number;
  superseded: boolean;
}

export interface GovernanceProposalDetail extends GovernanceProposal {
  description: string;
  eligibleTiers: string[];
  executorPackagePath: string | null;
  newMember: { address: string; tier: string } | null;
  createdTx: GovernanceTx | null;
  /** The tx whose ExecuteProposal call closed the proposal (executed or denied); null while open or script-executed. */
  executedTx: GovernanceTx | null;
  turnout: { castMembers: number; eligibleMembers: number | null; castPowerPercent: number | null };
  haltSchedule: GovernanceHaltSchedule | null;
  prevId: number | null;
  nextId: number | null;
}

export interface GovernanceVote {
  voter: GovernanceAccount;
  tier: string;
  choice: "YES" | "NO" | "ABSTAIN";
  power: number;
  txHash: string | null;
  votedAt: string | null;
}

export interface GovernanceMember {
  tier: string;
  address: string;
  nameTag: string | null;
  power: number;
  votes: { yes: number; no: number; abstain: number; total: number };
  proposalsAuthored: number;
}

export interface GovernancePage<T> {
  items: T[];
  page: { hasNext: boolean; totalCount: number };
}
