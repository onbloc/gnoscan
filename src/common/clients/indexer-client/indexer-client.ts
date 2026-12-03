/* eslint-disable @typescript-eslint/no-explicit-any */
import { ApolloClient, DocumentNode, HttpLink, InMemoryCache } from "@apollo/client";
import { IndexerQueryResult, PageOption, PageQueryResponse, QueryResponse } from "./types";
import axios, { AxiosInstance } from "axios";
import { GraphQLFormattedError } from "graphql";

export class IndexerClient {
  public apolloClient: ApolloClient;
  private axiosClient: AxiosInstance;

  constructor(url: string) {
    this.apolloClient = new ApolloClient({
      link: new HttpLink({ uri: url }),
      cache: new InMemoryCache(),
    });
    this.axiosClient = axios.create({
      baseURL: url,
    });
  }

  public async health(): Promise<boolean> {
    return this.axiosClient.get("/health", { timeout: 5000 }).then(response => response.data != undefined);
  }

  public query<T = any>(
    qry: DocumentNode,
    pageOption?: PageOption,
  ): Promise<IndexerQueryResult<QueryResponse<T>> | { data?: QueryResponse<T>; errors?: GraphQLFormattedError[] }> {
    if (pageOption) {
      return this.apolloClient
        .query<QueryResponse<T>>({
          query: qry,
          fetchPolicy: "no-cache",
          context: {
            headers: {
              "X-PAGE": pageOption.page,
              "X-PAGE-SIZE": pageOption.pageSize,
            },
          },
        })
        .then(result => ({ data: result.data as QueryResponse<T> }));
    }

    return this.axiosClient
      .post("", {
        query: qry.loc?.source.body,
      })
      .then<{ data?: QueryResponse<T>; errors?: GraphQLFormattedError[] }>(result => result?.data);
  }

  public pageQuery<T = any>(qry: DocumentNode): Promise<IndexerQueryResult<PageQueryResponse<T>>> {
    return this.apolloClient
      .query<PageQueryResponse<T>>({
        query: qry,
        fetchPolicy: "no-cache",
      })
      .then(result => ({ data: result.data as PageQueryResponse<T> }));
  }

  public queryWithOptions(qry: DocumentNode, pageOption: PageOption): Promise<IndexerQueryResult<any>> {
    return this.apolloClient
      .query<any>({
        query: qry,
        fetchPolicy: "no-cache",
        variables: {
          "X-PAGE": pageOption.page,
          "X-PAGE-SIZE": pageOption.pageSize,
        },
        context: {
          headers: {
            "X-PAGE": pageOption.page,
            "X-PAGE-SIZE": pageOption.pageSize,
          },
        },
      })
      .then(result => ({ data: result.data }));
  }
}
