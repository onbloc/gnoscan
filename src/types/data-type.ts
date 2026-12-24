/* eslint-disable @typescript-eslint/no-explicit-any */
import { TimeStamp } from "@/common/utils/date-util";
import { TxFee, TxSignature } from "@gnolang/tm2-js-client";
import { ADDRESS_LABEL_TYPE } from "@/common/values/address-label.constant";
import { DeliverTx } from "@/common/clients/node-client";
import { TransactionContractModel } from "@/repositories/api/transaction/response";

export interface Blog {
  index: number;
  title: string;
  path: string;
  date: string;
}

export interface Block {
  hash: string | null;
  height: number;
  time: string;
  numTxs: number;
  proposer: string;
  proposerRaw: string;
  totalFees: Amount | null;
}

export interface BlockSummaryInfo {
  hash?: string;
  hashBase64?: string;
  timeStamp: TimeStamp;
  network: string;
  blockHeight: number | null;
  blockHeightStr: string | undefined;
  transactions:
    | {
        hash: string;
        messages: any[];
        fee?: TxFee;
        signatures: TxSignature[];
        memo: string;
      }[]
    | undefined;
  numberOfTransactions: string;
  gas: string;
  proposerAddress: string;
  proposerRaw?: string;
  hasPreviousBlock?: boolean;
  hasNextBlock?: boolean;
}

export interface Amount {
  value: string;
  denom: string;
}

export interface TokenResourceMeta {
  id: string;
  name: string;
  denom?: string;
  pkg_path?: string;
  token_path?: string;
  symbol: string;
  decimals: number;
  chain_id: string;
  description: string;
  website_url: string;
  image: string;
}

/**
 * A GRC721 collection entry of gno-token-resource, keyed by `pkg_path`.
 * It has the GRC20 entry fields except `denom`, `token_path`, and `decimals`.
 */
export type NftCollectionResourceMeta = Omit<TokenResourceMeta, "denom" | "token_path" | "decimals">;

export interface TokenSummary {
  tokenId: string;
  slug: string;
  name: string;
  symbol: string;
  decimals: string | number;
  packagePath: string;
  owner: string;
  ownerName?: string;
  ownerLabel?: string | null;
  ownerLabelType?: ADDRESS_LABEL_TYPE | null;
  functions: string[];
  totalSupply: string | number;
  holders: number;
}

export interface Realm extends NewestRealm {
  storageUsage?: Amount;
  totalReleaseStorageUsage?: number;
  totalStorageUsage?: number;
  totalStorageDeposit?: Amount;
  totalUnlockDeposit?: Amount;
}

export interface RealmSummary {
  name: string;
  path: string;
  isEnableYn?: "Y" | "N" | string;
  realmAddress: string;
  publisherAddress: string;
  publisherName?: string;
  publisherLabel?: string | null;
  publisherLabelType?: ADDRESS_LABEL_TYPE | null;
  funcs: string[] | undefined;
  blockPublished: number;
  files:
    | {
        name: string;
        body: string;
      }[]
    | undefined;
  balance: Amount | null;
  contractCalls: number | null;
  totalUsedFees: Amount | null;
}

export interface TokenInfo {
  name: string;
  denom: string;
  symbol: string;
  decimals: number;
}

export interface Transaction {
  hash: string;
  hashBase64?: string;
  success: boolean;
  /** Set when this tx hasn't been confirmed yet — built from a raw mempool tx, not the indexer. */
  isPending?: boolean;
  numOfMessage: number;
  type: string;
  packagePath: string;
  functionName: string;
  blockHeight: number;
  from: string;
  fromName?: string;
  fromLabel?: string | null;
  fromLabelType?: ADDRESS_LABEL_TYPE | null;
  to?: string;
  toName?: string;
  toLabel?: string | null;
  toLabelType?: ADDRESS_LABEL_TYPE | null;
  amount: Amount;
  amountOut?: Amount;
  time: string;
  fee: Amount;
  gasUsed?: Amount;
  /** Only populated for a pending tx, where gas used isn't known yet. */
  gasWanted?: number;
  memo?: string;
  rawContent?: string;
  messages?: any[];
  events?: GnoEvent[];
}

export interface TokenHolder {
  rank: number;
  address: string;
  nameTag?: string | null;
  label?: string | null;
  labelType?: ADDRESS_LABEL_TYPE | null;
  balance: Amount;
  percentage: number;
}

export interface AccountListItem {
  rank: number;
  address: string;
  nameTag?: string | null;
  label?: string | null;
  labelType?: ADDRESS_LABEL_TYPE | null;
  balance: Amount;
  percentage: number;
  txCount: number;
  isVesting?: boolean;
  // RFC3339; omitted without a vesting schedule
  vestingEndTime?: string;
}

export interface TransactionContractInfo {
  messages: TransactionContractModel[];
  numOfMessage: number;
  rawContent: string;
}

export type NetTransferDirection = "received" | "sent";

export interface AssetTransfer {
  tokenId?: string;
  assetType: string;
  from: string;
  fromLabel?: string | null;
  fromLabelType?: ADDRESS_LABEL_TYPE | null;
  to: string;
  toLabel?: string | null;
  toLabelType?: ADDRESS_LABEL_TYPE | null;
  amount: Amount;
}

export interface NetTransfer {
  tokenId?: string;
  assetType: string;
  address: string;
  label?: string | null;
  labelType?: ADDRESS_LABEL_TYPE | null;
  direction: NetTransferDirection;
  amount: Amount;
}

export interface ActionAsset {
  assetType: string;
  key: string;
  value: string;
  label?: string | null;
  labelType?: ADDRESS_LABEL_TYPE | null;
  // Order assets only: hex hash of the tx that created the order.
  createdTxHash?: string;
}

export interface TransactionAction {
  tag: string;
  realm: string;
  type: string;
  assets: ActionAsset[];
}

export interface TransactionSummaryDetail {
  types: string[];
  transfers: AssetTransfer[];
  netTransfers: NetTransfer[];
  actions: TransactionAction[];
}

export interface TransactionSummaryInfo {
  network: string;
  timeStamp: TimeStamp;
  // deliver_tx result of this tx only
  txResult?: DeliverTx | null;
  gas: string;
  storageDeposit?: Amount;
  storageUsage?: number;
  transactionItem: Transaction | null;
  transactionEvents: GnoEvent[];
  hasApplicationError?: boolean;
  summary?: TransactionSummaryDetail | null;
}

export interface NewestRealm {
  hash: string;
  index: number;
  success: boolean;
  blockHeight: number;
  packageName: string;
  packagePath: string;
  creator: string;
  creatorName?: string;
  creatorLabel?: string | null;
  creatorLabelType?: ADDRESS_LABEL_TYPE | null;
  functionCount: number;
  totalCalls: number;
  totalGasUsed: Amount;
}

export interface GnoEvent {
  id: string;
  blockHeight: number;
  transactionHash: string;
  caller: string;
  callerName?: string;
  callerLabel?: string | null;
  callerLabelType?: ADDRESS_LABEL_TYPE | null;
  originCaller?: string;
  originCallerLabel?: string | null;
  originCallerLabelType?: ADDRESS_LABEL_TYPE | null;
  type: string;
  packagePath: string;
  functionName: string;
  time: string;
  attrs: {
    key: string;
    value: string;
  }[];
}

export interface SummaryGnotSupplyInfo {
  totalSupplyAmount: string;
  airdropSupplyAmount: string;
  airdropHolder: string;
}

export interface SummaryBlockInfo {
  blockHeight: string;
  blockTimeAverage: string;
  txPerBlockAverage: string;
}

export interface SummaryTransactionsInfo {
  totalTransactions: string;
  transactionFeeAverage: string;
  transactionTotalFee: string;
}

export interface SummaryAccountsInfo {
  totalAccounts: number;
  totalUsers: number;
  numOfValidators: string;
}

export interface TotalTransactionStatInfo {
  accounts: number;
  gasFee: number;
}

export interface MonthlyTransactionStatInfo {
  accounts: MonthlyAccountTransaction[];
  dailyTransactionInfo: Record<string, MonthlyDailyTransaction>;
  realmGasSharedInfoOfMonth: Record<string, Record<string, MonthlyRealmGasShared>>;
  realmGasSharedInfoOfWeek: Record<string, Record<string, MonthlyRealmGasShared>>;
  bestRealmsOfMonth: MonthlyRealmGasShared[];
  bestRealmsOfWeek: MonthlyRealmGasShared[];
}

export interface MonthlyAccountTransaction {
  account: string;
  accountLabel?: string | null;
  accountLabelType?: ADDRESS_LABEL_TYPE | null;
  totalTransaction: number;
  nonTransferTransaction: number;
}

export interface MonthlyDailyTransaction {
  totalGasFee: number;
  txCount: number;
}

export interface MonthlyRealmGasShared {
  packagePath: string;
  gasShared: number;
}

export interface TotalStorageDeposit {
  storageDepositAmount: Amount;
  storagePricePerByte: string;
  storageUsage: string;
}

export interface TotalDailyStorageDeposit {
  date: string;
  storageDepositAmount: number;
  unlockDepositAmount: number;
  totalStorageDepositAmount: number;
}
