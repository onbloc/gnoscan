import { UseQueryOptions } from "@tanstack/react-query";

import { QUERY_KEY } from "@/common/react-query/query-keys";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import { useApiRepositoryQuery } from "@/common/react-query/hoc/api";
import { RPC_REPOSITORY_KEY } from "@/common/values/query.constant";
import type { RealmStorage } from "@gnolang/gno-js-client";

export const useGetTotalStorageDeposit = (
  options?: UseQueryOptions<RealmStorage | null, Error, RealmStorage | null>,
) => {
  const { chainRepository } = useServiceProvider();

  return useApiRepositoryQuery(
    [QUERY_KEY.getTotalStorageDeposit],
    chainRepository,
    RPC_REPOSITORY_KEY.CHAIN_REPOSITORY,
    repository => repository.getTotalStorageDeposit(),
    options,
  );
};
