/* eslint-disable @typescript-eslint/no-explicit-any */
import { useNetworkProvider } from "@/common/hooks/provider/use-network-provider";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import {
  AddPackageValue,
  GRC20Info,
  RealmFunction,
  RealmTransaction,
  RealmTransactionInfo,
} from "@/repositories/realm-repository.ts";
import { mapTransactionByRealm } from "@/repositories/realm-repository.ts/mapper";
import { mapVMTransaction } from "@/repositories/response/transaction.mapper";
import { NewestRealm, Transaction } from "@/types/data-type";
import { InfiniteData, QueryKey, useInfiniteQuery, useQuery, keepPreviousData } from "@tanstack/react-query";
import { ApiInfiniteQueryOptions, ApiQueryOptions } from "@/common/react-query/query-options";
import { QUERY_KEY } from "./types";
import { CACHE_POLICY } from "@/common/values/query.constant";

const mapRealmPackageTransactions = (transactions: any[] | null): NewestRealm[] => {
  if (!transactions) {
    return [];
  }

  return transactions.flatMap((tx: any) =>
    tx.messages.map((message: any): NewestRealm => ({
      hash: tx.hash,
      index: tx.index,
      success: tx.success,
      blockHeight: tx.block_height,
      packageName: message.value.package.name,
      packagePath: message.value.package.path,
      creator: message.value.creator,
      functionCount: 0,
      totalCalls: 0,
      totalGasUsed: {
        value: "0",
        denom: "GNOT",
      },
    })),
  );
};

const sortRealmsByBlockHeightDesc = (realms: any) =>
  realms.sort((item1: any, item2: any) => item2.blockHeight - item1.blockHeight);

export const useGetRealmsQuery = (options?: ApiQueryOptions<any>) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<any, Error>({
    queryKey: [QUERY_KEY.getRealms, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || ""],
    queryFn: async () => {
      if (!realmRepository) {
        return [];
      }
      return mapRealmPackageTransactions(await realmRepository.getRealms());
    },
    select: sortRealmsByBlockHeightDesc,
    enabled: !!realmRepository,
    ...options,
    retry: 1,
    placeholderData: keepPreviousData,
  });
};

export const useGetLatestRealmsQuery = (options?: ApiQueryOptions<any>) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<any, Error>({
    queryKey: [QUERY_KEY.getLatestRealms, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || ""],
    queryFn: async () => {
      if (!realmRepository) {
        return [];
      }
      return mapRealmPackageTransactions(await realmRepository.getLatestRealms());
    },
    select: sortRealmsByBlockHeightDesc,
    retry: 1,
    enabled: !!realmRepository,
    ...options,
    placeholderData: keepPreviousData,
  });
};

export const useGetRealmQuery = (
  packagePath: string | null,
  options?: ApiQueryOptions<RealmTransaction<AddPackageValue> | null>,
) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<RealmTransaction<AddPackageValue> | null, Error>({
    queryKey: [QUERY_KEY.getRealm, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || "", packagePath],
    queryFn: async () => {
      if (!realmRepository || !packagePath) {
        return null;
      }

      const result = await realmRepository.getRealm(packagePath);
      if (!result) {
        return null;
      }

      const balance = await realmRepository.getRealmBalance(packagePath);
      return { ...result, balance } as RealmTransaction<AddPackageValue>;
    },
    retry: 1,
    enabled: !!realmRepository,
    ...options,
  });
};

export const useGetRealmFunctionsQuery = (
  packagePath: string | null,
  options?: ApiQueryOptions<RealmFunction[] | null>,
) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<RealmFunction[] | null, Error>({
    queryKey: [
      QUERY_KEY.getRealmFunctions,
      currentNetwork?.rpcUrl || "",
      currentNetwork?.indexerUrl || "",
      packagePath,
    ],
    queryFn: async () => {
      if (!realmRepository || !packagePath) {
        return null;
      }
      const result = await realmRepository.getRealmFunctions(decodeURIComponent(packagePath));
      return result;
    },
    retry: 1,
    enabled: !!realmRepository && !!packagePath,
    ...CACHE_POLICY.COLD,
    ...options,
  });
};

export const useGetRealmPackagesInfinity = (options?: ApiInfiniteQueryOptions<any | null, Error, string | null>) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useInfiniteQuery<any | null, Error, InfiniteData<any | null, string | null>, QueryKey, string | null>({
    queryKey: [QUERY_KEY.getRealmPackages, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || ""],
    initialPageParam: null,
    getNextPageParam: lastPage => {
      if (!lastPage) {
        return null;
      }

      return lastPage?.pageInfo?.last || null;
    },
    queryFn: async context => {
      if (!realmRepository) {
        return null;
      }
      const cursor = context.pageParam;
      const response = await realmRepository.getRealmPackages(cursor);
      const transactions = response?.transactions.flatMap(tx =>
        tx.messages.map(message => ({
          hash: tx.hash,
          index: tx.index,
          success: tx.success,
          blockHeight: tx.block_height,
          packageName: message.value.package?.name || "",
          packagePath: message.value.package?.path || "",
          creator: message.value.creator,
          functionCount: 0,
          totalCalls: 0,
          totalGasUsed: {
            value: "0",
            denom: "GNOT",
          },
        })),
      );

      return {
        pageInfo: response?.pageInfo,
        transactions: transactions || [],
      };
    },
    retry: 1,
    enabled: !!realmRepository,
    placeholderData: keepPreviousData,
    ...options,
  });
};

export const useGetRealmTransactionInfoQuery = (
  packagePath: string,
  options?: ApiQueryOptions<RealmTransactionInfo | null>,
) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<RealmTransactionInfo | null, Error>({
    queryKey: [
      QUERY_KEY.getRealmTransactionInfo,
      currentNetwork?.rpcUrl || "",
      currentNetwork?.indexerUrl || "",
      packagePath,
    ],
    queryFn: async () => {
      if (!realmRepository) {
        return null;
      }
      const result = await realmRepository.getRealmTransactionInfo(packagePath).catch(() => ({
        msgCallCount: 0,
        gasUsed: 0,
      }));
      return result;
    },
    retry: 1,
    enabled: !!realmRepository,
    ...options,
  });
};

export const useGetRealmTransactionInfosByFromHeightQuery = (
  fromHeight: number | null | undefined,
  options?: ApiQueryOptions<{ [key in string]: RealmTransactionInfo } | null>,
) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<{ [key in string]: RealmTransactionInfo } | null, Error>({
    queryKey: [
      QUERY_KEY.getRealmTransactionInfosByFromHeight,
      currentNetwork?.rpcUrl || "",
      currentNetwork?.indexerUrl || "",
      fromHeight,
    ],
    queryFn: async () => {
      if (!realmRepository || !fromHeight) {
        return null;
      }
      const result = await realmRepository.getRealmTransactionInfos(fromHeight);
      return result;
    },
    retry: 1,
    enabled: !!realmRepository,
    ...options,
  });
};

export const useGetRealmTransactionInfosQuery = (
  options?: ApiQueryOptions<{ [key in string]: RealmTransactionInfo } | null>,
) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<{ [key in string]: RealmTransactionInfo } | null, Error>({
    queryKey: [QUERY_KEY.getRealmFunctions, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || ""],
    queryFn: async () => {
      if (!realmRepository) {
        return null;
      }
      return await realmRepository.getRealmTransactionInfos();
    },
    retry: 1,
    enabled: !!realmRepository,
    ...options,
  });
};

export const useGetRealmTransactionsQuery = (realmPath: string | null, options?: ApiQueryOptions<Transaction[]>) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<Transaction[], Error>({
    queryKey: [
      QUERY_KEY.getRealmTransactions,
      currentNetwork?.rpcUrl || "",
      currentNetwork?.indexerUrl || "",
      realmPath,
    ],
    queryFn: async () => {
      if (!realmRepository || !realmPath) {
        return [];
      }
      const transactions = await realmRepository.getRealmTransactions(realmPath);
      if (!transactions) {
        return [];
      }

      return transactions.map(mapVMTransaction);
    },
    retry: 1,
    select: data => data.sort((item1, item2) => item2.blockHeight - item1.blockHeight),
    enabled: !!realmRepository && !!realmPath,
    ...options,
  });
};

export const useGetHoldersQuery = (realmPath: string | null, options?: ApiQueryOptions<number>) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<number, Error>({
    queryKey: [QUERY_KEY.getHoldersQuery, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || "", realmPath],
    queryFn: async () => {
      if (!realmRepository || !realmPath) {
        return 0;
      }

      return realmRepository.getTokenHolders(realmPath);
    },
    retry: 1,
    enabled: !!realmRepository && !!realmPath,
    ...options,
  });
};

export const useGetRealmTotalSupplyQuery = (realmPath: string | null, options?: ApiQueryOptions<string>) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<string, Error>({
    queryKey: [
      QUERY_KEY.getRealmTotalSupply,
      currentNetwork?.rpcUrl || "",
      currentNetwork?.indexerUrl || "",
      realmPath,
    ],
    queryFn: async () => {
      if (!realmRepository || !realmPath) {
        return "0";
      }
      const totalSupply = await realmRepository.getRealmTotalSupply(realmPath);
      return totalSupply || "0";
    },
    retry: 1,
    enabled: !!realmRepository && !!realmPath,
    ...options,
  });
};

export const useGetRealmTransactionsWithArgsQuery = (
  realmPath: string | null,
  options?: ApiQueryOptions<Transaction[]>,
) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<Transaction[], Error>({
    queryKey: [
      QUERY_KEY.getRealmTransactionsWithArgs,
      currentNetwork?.rpcUrl || "",
      currentNetwork?.indexerUrl || "",
      realmPath,
    ],
    queryFn: async () => {
      if (!realmRepository || !realmPath) {
        return [];
      }
      const transactions = await realmRepository.getRealmTransactionsWithArgs(realmPath);
      if (!transactions) {
        return [];
      }

      return transactions.map(mapTransactionByRealm);
    },
    retry: 1,
    select: data => data.sort((item1, item2) => item2.blockHeight - item1.blockHeight),
    enabled: !!realmRepository && !!realmPath,
    ...options,
  });
};

export const useGetGRC20Tokens = (options?: ApiQueryOptions<GRC20Info[]>) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<GRC20Info[], Error>({
    queryKey: [QUERY_KEY.getGRC20Tokens, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || ""],
    queryFn: async () => {
      if (!realmRepository) {
        return [];
      }
      const tokens = await realmRepository.getTokens();
      return tokens || [];
    },
    retry: 1,
    enabled: !!realmRepository,
    ...options,
    placeholderData: keepPreviousData,
  });
};

export const useGetGRC20Token = (
  packagePath: string | null,
  options?: ApiQueryOptions<{
    realmTransaction: RealmTransaction<AddPackageValue>;
    tokenInfo: GRC20Info;
  } | null>,
) => {
  const { currentNetwork } = useNetworkProvider();
  const { realmRepository } = useServiceProvider();

  return useQuery<
    {
      realmTransaction: RealmTransaction<AddPackageValue>;
      tokenInfo: GRC20Info;
    } | null,
    Error
  >({
    queryKey: [QUERY_KEY.getGRC20Token, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || "", packagePath],
    queryFn: async () => {
      if (!realmRepository || !packagePath) {
        return null;
      }

      const result = await realmRepository.getToken(packagePath);
      if (!result) {
        return null;
      }

      return result;
    },
    retry: 1,
    enabled: !!realmRepository && !!packagePath,
    ...options,
  });
};
