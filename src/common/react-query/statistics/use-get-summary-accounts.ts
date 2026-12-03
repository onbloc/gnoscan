import { ApiQueryOptions } from "@/common/react-query/query-options";

import { QUERY_KEY } from "@/common/react-query/query-keys";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import { GetSummaryAccountsResponse } from "@/repositories/api/statistics/response";
import { useApiRepositoryQuery } from "@/common/react-query/hoc/api";
import { API_REPOSITORY_KEY, DASHBOARD_DATA_REFETCHING_INTERVAL } from "@/common/values/query.constant";
import { retryStatisticsQuery } from "./statistics-query-policy";

export const useGetSummaryAccounts = (options?: ApiQueryOptions<GetSummaryAccountsResponse>) => {
  const { apiStatisticsRepository } = useServiceProvider();

  return useApiRepositoryQuery(
    [QUERY_KEY.getSummaryAccounts],
    apiStatisticsRepository,
    API_REPOSITORY_KEY.STATISTICS_REPOSITORY,
    repository => repository.getSummaryAccounts(),
    {
      retry: retryStatisticsQuery,
      ...options,
      refetchInterval: DASHBOARD_DATA_REFETCHING_INTERVAL,
    },
  );
};
