import { UseQueryResult } from "@tanstack/react-query";
import { ApiQueryOptions } from "@/common/react-query/query-options";

import { QUERY_KEY } from "@/common/react-query/query-keys";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import { GetBlocksRequestParameters } from "@/repositories/api/block/request";
import { GetBlocksResponse } from "@/repositories/api/block/response";
import { useApiRepositoryPageQuery } from "@/common/react-query/hoc/api";
import { API_REPOSITORY_KEY, CACHE_POLICY } from "@/common/values/query.constant";

/**
 * Basic hooks to get block data from the API
 *
 * This hook fetches block data directly from the API and returns the data in its original format.
 * Fetches one page; the previous page stays on screen while the next one loads.
 *
 * Notes: The source data returned by this hook is found in `use-api-blocks.ts`.
 * mapped to the format used by your application.
 *
 * @param params - API request parameters
 * @param options - @tanstack/react-query options
 * @returns Original block data fetched from the API and the status of the query
 */
export const useGetBlocks = (
  params: GetBlocksRequestParameters = {},
  options?: ApiQueryOptions<GetBlocksResponse>,
): UseQueryResult<GetBlocksResponse, Error> => {
  const { apiBlockRepository } = useServiceProvider();

  return useApiRepositoryPageQuery(
    [QUERY_KEY.getBlocks],
    params,
    apiBlockRepository,
    API_REPOSITORY_KEY.BLOCK_REPOSITORY,
    (repository, pageParams) => repository.getBlocks(pageParams),
    {
      ...CACHE_POLICY.LIVE,
      // A list pinned to a block height never changes, so it needs no refetch.
      staleTime: params.snapshotHeight === undefined ? CACHE_POLICY.LIVE.staleTime : Infinity,
      ...options,
    },
  );
};
