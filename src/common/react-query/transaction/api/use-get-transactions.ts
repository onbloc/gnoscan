import { UseQueryResult } from "@tanstack/react-query";
import { ApiQueryOptions } from "@/common/react-query/query-options";

import { QUERY_KEY } from "@/common/react-query/query-keys";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import { GetTransactionsRequestParameters } from "@/repositories/api/transaction/request";
import { GetTransactionsResponse } from "@/repositories/api/transaction/response";
import { useApiRepositoryPageQuery } from "@/common/react-query/hoc/api";
import { API_REPOSITORY_KEY, CACHE_POLICY } from "@/common/values/query.constant";

/**
 * Basic hooks to get transactions data from the API
 *
 * This hook fetches transactions data directly from the API and returns the data in its original format.
 * Fetches one page; the previous page stays on screen while the next one loads.
 *
 * Notes: This hook provides raw transaction data from the API.
 * Use this when you need to access transaction information with specific query parameters.
 *
 * @param params - API request parameters
 * @param options - @tanstack/react-query options
 * @returns Original transactions data fetched from the API and the status of the query
 */
export const useGetTransactions = (
  params: GetTransactionsRequestParameters = {},
  options?: ApiQueryOptions<GetTransactionsResponse>,
): UseQueryResult<GetTransactionsResponse, Error> => {
  const { apiTransactionRepository } = useServiceProvider();

  return useApiRepositoryPageQuery(
    [QUERY_KEY.getTransactions],
    params,
    apiTransactionRepository,
    API_REPOSITORY_KEY.TRANSACTION_REPOSITORY,
    (repository, pageParams) => repository.getTransactions(pageParams),
    {
      ...CACHE_POLICY.LIVE,
      // A list pinned to a block height never changes, so it needs no refetch.
      staleTime: params.snapshotHeight === undefined ? CACHE_POLICY.LIVE.staleTime : Infinity,
      ...options,
    },
  );
};
