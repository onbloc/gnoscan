import { UseQueryResult } from "@tanstack/react-query";
import { ApiQueryOptions } from "@/common/react-query/query-options";

import { QUERY_KEY } from "@/common/react-query/query-keys";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import { GetAccountNativeBalanceHistoryRequest } from "@/repositories/api/account/request";
import { GetAccountNativeBalanceHistoryResponse } from "@/repositories/api/account/response";
import { useApiRepositoryQuery } from "@/common/react-query/hoc/api";
import { API_REPOSITORY_KEY, CACHE_POLICY } from "@/common/values/query.constant";

export const useGetAccountNativeBalanceHistory = (
  params: GetAccountNativeBalanceHistoryRequest,
  options?: ApiQueryOptions<GetAccountNativeBalanceHistoryResponse>,
): UseQueryResult<GetAccountNativeBalanceHistoryResponse, Error> => {
  const { apiAccountRepository } = useServiceProvider();

  return useApiRepositoryQuery(
    [QUERY_KEY.getAccountNativeBalanceHistory, params],
    apiAccountRepository,
    API_REPOSITORY_KEY.ACCOUNT_REPOSITORY,
    repository => repository.getAccountNativeBalanceHistory(params),
    {
      ...CACHE_POLICY.WARM,
      ...options,
      enabled: !!params.address && options?.enabled !== false,
    },
  );
};
