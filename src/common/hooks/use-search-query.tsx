/* eslint-disable @typescript-eslint/no-explicit-any */
import { SEARCH_TITLE } from "@/components/ui/search-result/search-result";
import { useQuery, UseQueryResult } from "@tanstack/react-query";
import { useGetGRC20Tokens, useGetRealmsQuery } from "../react-query/realm";
import { useUsername } from "./account/use-username";
export interface keyOfSearch {
  [key: string]: {
    address?: string;
    username?: string;
    packagePath?: string;
    name?: string;
    tokenId?: string;
    symbol?: string;
  }[];
}

const useSearchQuery = (keyword: string) => {
  const { data: tokens } = useGetGRC20Tokens();
  const { data: realms } = useGetRealmsQuery();
  const { usernames } = useUsername();

  const { data }: UseQueryResult<keyOfSearch> = useQuery({
    queryKey: ["info/search/keyword", keyword, tokens?.length, realms?.length, Object.values(usernames || {}).length],
    queryFn: async () => {
      const users = Object.entries(usernames || {})
        .filter(entry => entry[0].includes(keyword) || entry[1].includes(keyword))
        .map(entry => ({
          username: entry[0],
          address: entry[1],
        }))
        .sort((u1, u2) => (u1.address > u2.address ? 1 : -1))
        .filter((_, index) => index < 5);
      const filteredAddresses = users;

      const filteredTokens =
        tokens
          ?.filter(token => token?.packagePath.includes(keyword) || token?.name.includes(keyword))
          .sort((t1, t2) => (t1.packagePath > t2.packagePath ? 1 : -1))
          .filter((_, index) => index < 5) || [];

      const filteredRealms =
        (realms as { packagePath: string; packageName: string }[])
          ?.filter(realm => {
            if (filteredTokens.findIndex(token => token.packagePath === realm.packagePath) > -1) {
              return false;
            }
            return realm?.packagePath?.includes(keyword) || realm.packageName.includes(keyword);
          })
          .sort((r1, r2) => (r1.packagePath > r2.packagePath ? 1 : -1))
          .filter((_, index) => index < 5) || [];

      const searchResult: keyOfSearch = {};
      if (filteredAddresses.length > 0) {
        searchResult[SEARCH_TITLE.ACCOUNTS] = filteredAddresses;
      }
      if (filteredTokens.length > 0) {
        searchResult[SEARCH_TITLE.TOKENS] = filteredTokens.map(token => ({
          name: token.name,
          packagePath: token.packagePath,
          tokenId: token.tokenId,
          symbol: token.symbol,
        }));
      }
      if (filteredRealms.length > 0) {
        searchResult[SEARCH_TITLE.REALMS] = filteredRealms.map((realm: any) => ({
          packagePath: realm.packagePath,
        }));
      }

      return searchResult;
    },
    enabled: keyword.length > 1,
  });
  return {
    result: data,
  };
};

export default useSearchQuery;
