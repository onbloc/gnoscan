import { ApiQueryOptions } from "@/common/react-query/query-options";

import { QUERY_KEY } from "@/common/react-query/query-keys";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import { GetGnotPriceResponse } from "@/repositories/api/statistics/response";
import { useApiRepositoryQuery } from "@/common/react-query/hoc/api";
import { API_REPOSITORY_KEY } from "@/common/values/query.constant";

export const useGetGnotPrice = (options?: ApiQueryOptions<GetGnotPriceResponse>) => {
  const { apiStatisticsRepository } = useServiceProvider();

  return useApiRepositoryQuery(
    [QUERY_KEY.getGnotPrice],
    apiStatisticsRepository,
    API_REPOSITORY_KEY.STATISTICS_REPOSITORY,
    repository => repository.getGnotPrice(),
    { staleTime: 60_000, refetchInterval: 60_000, retry: 1, ...options },
  );
};
