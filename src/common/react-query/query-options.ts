import { InfiniteData, QueryKey, UseInfiniteQueryOptions, UseQueryOptions } from "@tanstack/react-query";

/** Caller-supplied options of a query hook; the hook owns the key and the fetcher. */
export type ApiQueryOptions<TData, TError = Error> = Omit<
  UseQueryOptions<TData, TError, TData>,
  "queryKey" | "queryFn"
>;

/** Caller-supplied options of an infinite query hook; the hook owns the key, fetcher and paging. */
export type ApiInfiniteQueryOptions<TData, TError = Error, TPageParam = unknown> = Omit<
  UseInfiniteQueryOptions<TData, TError, InfiniteData<TData, TPageParam>, QueryKey, TPageParam>,
  "queryKey" | "queryFn" | "initialPageParam" | "getNextPageParam"
>;
