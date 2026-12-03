import { useQuery } from "@tanstack/react-query";
import { ApiQueryOptions } from "@/common/react-query/query-options";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import { TokenSupplyInfo, ValidatorInfo } from "@/repositories/chain-repository";
import { QUERY_KEY } from "./types";
import { useNetworkProvider } from "@/common/hooks/provider/use-network-provider";

export const useGetTokenSupplyQuery = (options?: ApiQueryOptions<TokenSupplyInfo | null>) => {
  const { currentNetwork } = useNetworkProvider();
  const { chainRepository } = useServiceProvider();

  return useQuery<TokenSupplyInfo | null, Error>({
    queryKey: [QUERY_KEY.getTokenSupply, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || ""],
    queryFn: () => {
      if (!chainRepository) {
        return null;
      }
      return chainRepository.getTokenSupply();
    },
    enabled: !!chainRepository,
    ...options,
  });
};

export const useGetValidatorsQuery = (height: number, options?: ApiQueryOptions<string[] | null>) => {
  const { currentNetwork } = useNetworkProvider();
  const { chainRepository } = useServiceProvider();

  return useQuery<string[] | null, Error>({
    queryKey: [QUERY_KEY.getValidators, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || ""],
    queryFn: () => {
      if (!chainRepository) {
        return null;
      }
      return chainRepository.getValidators(height);
    },
    enabled: !!chainRepository,
    ...options,
  });
};

export const useGetValidatorInfosQuery = (options?: ApiQueryOptions<ValidatorInfo[] | null>) => {
  const { currentNetwork } = useNetworkProvider();
  const { chainRepository } = useServiceProvider();

  return useQuery<ValidatorInfo[] | null, Error>({
    queryKey: [QUERY_KEY.getValidatorInfos, currentNetwork?.rpcUrl || "", currentNetwork?.indexerUrl || ""],
    queryFn: () => {
      if (!chainRepository) {
        return [];
      }
      return chainRepository.getValidatorInfos(currentNetwork?.chainId || "");
    },
    enabled: !!chainRepository,
    ...options,
  });
};
