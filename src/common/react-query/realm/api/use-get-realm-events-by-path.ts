import { UseQueryResult } from "@tanstack/react-query";
import { ApiQueryOptions } from "@/common/react-query/query-options";

import { QUERY_KEY } from "@/common/react-query/query-keys";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import { GetRealmEventsRequest } from "@/repositories/api/realm/request";
import { GetRealmEventsResponse } from "@/repositories/api/realm/response";
import { useApiRepositoryPageQuery } from "@/common/react-query/hoc/api";
import { API_REPOSITORY_KEY } from "@/common/values/query.constant";

/**
 * Basic hooks to get realm events data from the API
 *
 * This hook fetches realm events data directly from the API and returns the data in its original format.
 * Uses the realm path to retrieve events associated with a specific realm.
 *
 * Notes: The source data returned by this hook is found in `use-api-realm-events.ts`.
 * mapped to the format used by your application.
 *
 * @param path - The path identifier to fetch events for a specific realm
 * @param options - @tanstack/react-query options
 * @returns Original realm events data fetched from the API and the status of the query
 */
export const useGetRealmEventsByPath = (
  params: GetRealmEventsRequest,
  options?: ApiQueryOptions<GetRealmEventsResponse>,
): UseQueryResult<GetRealmEventsResponse, Error> => {
  const { apiRealmRepository } = useServiceProvider();

  return useApiRepositoryPageQuery(
    [QUERY_KEY.getRealmEventsByPath],
    params,
    apiRealmRepository,
    API_REPOSITORY_KEY.REALM_REPOSITORY,
    (repository, pageParams) => repository.getRealmEvents(pageParams),
    { ...options, enabled: !!params.path && options?.enabled !== false },
  );
};
