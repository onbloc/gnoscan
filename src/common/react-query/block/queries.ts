import { InfiniteData, QueryKey, useInfiniteQuery, useQuery, keepPreviousData } from "@tanstack/react-query";
import { ApiInfiniteQueryOptions, ApiQueryOptions } from "@/common/react-query/query-options";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import { QUERY_KEY } from "./types";
import { Block } from "@/types/data-type";
import { toBech32Address } from "@/common/utils/bech32.utility";
import { BlockResults, NodeResponseBlock } from "@/common/clients/node-client";
import { useNetworkProvider } from "@/common/hooks/provider/use-network-provider";
import { BlockInfo } from "@gnolang/tm2-js-client";
import { CACHE_POLICY } from "@/common/values/query.constant";

export const useGetLatestBlockHeightQuery = (options?: ApiQueryOptions<number | null>) => {
  const { currentNetwork } = useNetworkProvider();
  const { blockRepository } = useServiceProvider();

  return useQuery<number | null, Error>({
    queryKey: [QUERY_KEY.latestBlockHeight, currentNetwork?.chainId || "", currentNetwork?.rpcUrl || ""],
    queryFn: () => {
      if (!blockRepository) {
        return null;
      }
      return blockRepository.getLatestBlockHeight().catch(() => null);
    },
    ...CACHE_POLICY.LIVE,
    ...options,
    enabled: !!blockRepository && (options?.enabled ?? true),
  });
};

export const useGetLatestBlockHeightIntervalQuery = (options?: ApiQueryOptions<number | null>) => {
  return useGetLatestBlockHeightQuery({ ...options, refetchInterval: 5_000 });
};

export const useGetBlockQuery = (blockHeight: number | null, options?: ApiQueryOptions<BlockInfo | null>) => {
  const { currentNetwork } = useNetworkProvider();
  const { blockRepository } = useServiceProvider();

  return useQuery<BlockInfo | null, Error>({
    queryKey: [QUERY_KEY.getBlock, currentNetwork?.rpcUrl || "", blockHeight],
    queryFn: () => {
      if (!blockRepository || !blockHeight) {
        return null;
      }
      return blockRepository.getBlock(blockHeight);
    },
    retry: 1,
    enabled: !!blockRepository && !!blockHeight,
    placeholderData: keepPreviousData,
    ...CACHE_POLICY.COLD,
    ...options,
  });
};

export const useGetBlockTimeQuery = (blockHeight: number, options?: ApiQueryOptions<string | null>) => {
  const { currentNetwork } = useNetworkProvider();
  const { blockRepository } = useServiceProvider();

  return useQuery<string | null, Error>({
    queryKey: [QUERY_KEY.getBlockTime, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || "", blockHeight],
    queryFn: async () => {
      if (!blockRepository) {
        return null;
      }
      return blockRepository.getBlockTime(blockHeight);
    },
    ...options,
  });
};

export const useGetBlocksQuery = (
  latestHeight: number | null | undefined,
  options?: ApiInfiniteQueryOptions<Block[] | null, Error, number>,
) => {
  const { currentNetwork } = useNetworkProvider();
  const { blockRepository } = useServiceProvider();

  return useInfiniteQuery<Block[] | null, Error, InfiniteData<Block[] | null, number>, QueryKey, number>({
    queryKey: [QUERY_KEY.getBlocks, currentNetwork?.rpcUrl || "", latestHeight],
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) => {
      if (!lastPage) {
        return undefined;
      }
      if (lastPage.find(block => block.height === 1)) {
        return undefined;
      }
      return pages.length + 1;
    },
    queryFn: context => {
      const page = context.pageParam;
      if (!blockRepository || latestHeight === undefined) {
        return null;
      }

      if (latestHeight === null) {
        throw new Error("not supported");
      }

      const maxHeight = latestHeight - (page - 1) * 20;
      const minHeight = maxHeight - 20 > 0 ? maxHeight - 20 : 0;
      return blockRepository.getBlocks(minHeight + 1, maxHeight).then(blockMetas =>
        blockMetas.map(block => {
          const proposerAddress = Array.isArray(block.header.proposer_address)
            ? toBech32Address("g", block.header.proposer_address)
            : block.header.proposer_address;

          return {
            hash: block.block_id.hash,
            height: Number(block.header.height),
            time: new Date(block.header.time).toString(),
            numTxs: Number(block.header.num_txs || 0),
            proposer: proposerAddress,
            proposerRaw: proposerAddress,
            totalFees: null,
          };
        }),
      );
    },
    retry: 1,
    placeholderData: keepPreviousData,
    enabled: !!blockRepository || !!latestHeight,
    ...options,
  });
};

export const useGetBlockResultQuery = (height: number, options?: ApiQueryOptions<BlockResults | null>) => {
  const { currentNetwork } = useNetworkProvider();
  const { blockRepository } = useServiceProvider();

  return useQuery<BlockResults | null, Error>({
    queryKey: [QUERY_KEY.getBlockResult, currentNetwork?.rpcUrl || "", height],
    queryFn: () => {
      if (!blockRepository) {
        return null;
      }
      return blockRepository.getBlockResult(height);
    },
    retry: 1,
    enabled: !!blockRepository && height > 0,
    placeholderData: keepPreviousData,
    ...options,
  });
};
