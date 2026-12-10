import { useTokenResourceMeta } from "@/common/hooks/common/use-token-resource-meta";
import { useGetTokenMetaByPath } from "@/common/react-query/token/api/use-get-token-meta-by-path";
import { isUgnot, toGNOTAmount } from "@/common/utils/native-token-utility";
import { makeDisplayTokenAmount } from "@/common/utils/string-util";
import { stripTokenKeySymbol } from "@/common/utils/token.utility";
import { Amount } from "@/types/data-type";
import axios from "axios";
import React from "react";

// react-query's default retry count.
const TOKEN_META_MAX_RETRIES = 3;

// A 404 means the token has no metadata (e.g. non GRC20 tokens), so retrying only delays
// the fallback display. Other failures may be transient and keep the default retries.
export const retryTokenMetaRequest = (failureCount: number, error: unknown) =>
  !(axios.isAxiosError(error) && error.response?.status === 404) && failureCount < TOKEN_META_MAX_RETRIES;

export function useTokenMetaAmount(amountInfo?: Amount) {
  const denom = amountInfo?.denom?.trim();
  // Native denoms (e.g. ugnot) are not served by the token-meta API; skip the
  // request and resolve them via the native-token utility instead.
  const isNativeDenom = !!denom && isUgnot(denom);

  const { hasTokenResourceMeta, getTokenMeta } = useTokenResourceMeta();
  const hasResourceMeta = !isNativeDenom && !!denom && hasTokenResourceMeta(denom);
  // The static resource list is the first-choice source; only hit the token-meta API
  // for tokens it doesn't cover.
  const skipTokenMetaFetch = isNativeDenom || hasResourceMeta;

  // Query by the full denom: a bare packagePath is ambiguous for multi-token (factory) realms.
  const {
    data: response,
    isPending,
    fetchStatus,
  } = useGetTokenMetaByPath(skipTokenMetaFetch ? "" : denom || "", {
    retry: retryTokenMetaRequest,
  });
  // A disabled lookup is idle; a retry paused while offline still counts as loading so the raw amount never flashes.
  const isLoading = isPending && fetchStatus !== "idle";
  const tokenMeta = response?.data;

  const amount: Amount | null = React.useMemo(() => {
    if (!amountInfo || !denom) return null;
    if (isNativeDenom) return toGNOTAmount(amountInfo.value, denom);

    const backendMeta =
      tokenMeta && tokenMeta.decimals !== undefined
        ? { name: "", symbol: tokenMeta.symbol || denom, decimals: tokenMeta.decimals }
        : undefined;

    if (hasResourceMeta || backendMeta) {
      const resolved = getTokenMeta(denom, backendMeta || { name: "", symbol: denom, decimals: 0 });
      return {
        denom: resolved.symbol || denom,
        value: makeDisplayTokenAmount(amountInfo.value, resolved.decimals),
      };
    }

    // Raw fallback still goes through getTokenMeta so shared overrides (GNFT symbol, wugnot decimals) apply.
    const raw = toGNOTAmount(amountInfo.value, stripTokenKeySymbol(denom) || denom);
    const resolved = getTokenMeta(denom, { name: "", symbol: raw.denom, decimals: 0 });
    return {
      denom: resolved.symbol || raw.denom,
      value: resolved.decimals ? makeDisplayTokenAmount(amountInfo.value, resolved.decimals) : raw.value,
    };
  }, [amountInfo, denom, hasResourceMeta, tokenMeta, isNativeDenom, getTokenMeta]);

  return { amount, isLoading };
}
