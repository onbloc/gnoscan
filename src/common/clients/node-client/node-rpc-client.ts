import { decodeTypedValue, EvalJSONResult } from "@gnolang/gno-js-client";
import { BlockInfo } from "@gnolang/tm2-js-client";
import { FallbackRPCClient, HttpRPCClient, RPCClient, RPCResponse, makeRPCRequest } from "../rpc-client";
import {
  NodeClient,
  NodeResponseABCIInfo,
  NodeResponseABCIQuery,
  NodeResponseBlockResults,
  NodeResponseBlockchainInfo,
  NodeResponseGenesis,
  NodeResponseStatus,
  NodeResponseTx,
  NodeResponseValidators,
} from "./types";
import {
  extractStringFromResponse,
  makeRPCUrl,
  prepareVMABCIEvaluateExpressionQuery,
  prepareVMABCIQuery,
  prepareVMABCIQueryWithSeparator,
} from "./utility";

function handleResponse<T>(response: RPCResponse<T>): T {
  if (!response.result) {
    throw new Error("error");
  }
  return response.result;
}

function evalQueryData(packagePath: string, funcName: string, args: (string | number)[]) {
  const expression = `${funcName}(${args.map(arg => JSON.stringify(arg)).join(",")})`;
  return prepareVMABCIEvaluateExpressionQuery([packagePath, expression]);
}

export class NodeRPCClient implements NodeClient {
  private rpcClient: RPCClient;
  private chainId: string;

  constructor(rpcUrl: string, chainId?: string, fallbackRpcUrl?: string | null) {
    const currentRPCUrl = makeRPCUrl(rpcUrl);
    const currentFallbackRPCUrl = fallbackRpcUrl ? makeRPCUrl(fallbackRpcUrl) : null;

    // Without a fallback endpoint there is nothing to rotate to, so keep the plain client.
    this.rpcClient = currentFallbackRPCUrl
      ? new FallbackRPCClient(currentRPCUrl.httpUrl, currentFallbackRPCUrl.httpUrl)
      : new HttpRPCClient(currentRPCUrl.httpUrl);
    this.chainId = chainId || "";
  }

  health(): Promise<boolean> {
    const request = makeRPCRequest({
      method: "health",
      params: [],
    });

    return this.rpcClient.call(request).then(response => response.result !== undefined);
  }

  status(): Promise<NodeResponseStatus> {
    const request = makeRPCRequest({
      method: "status",
      params: ["0"],
    });

    return this.rpcClient.call<NodeResponseStatus>(request).then(handleResponse);
  }

  genesis(): Promise<NodeResponseGenesis> {
    const request = makeRPCRequest({
      method: "genesis",
      params: [],
    });

    return this.rpcClient.call<NodeResponseGenesis>(request).then(handleResponse);
  }

  block(height: number): Promise<BlockInfo> {
    const request = makeRPCRequest({
      method: "block",
      params: [height.toString()],
    });

    return this.rpcClient.call<BlockInfo>(request).then(handleResponse);
  }

  blockResults(height: number): Promise<NodeResponseBlockResults> {
    const request = makeRPCRequest({
      method: "block_results",
      params: [height.toString()],
    });

    return this.rpcClient.call<NodeResponseBlockResults>(request).then(handleResponse);
  }

  blockchain(minHeight: number, maxHeight: number): Promise<NodeResponseBlockchainInfo> {
    const request = makeRPCRequest({
      method: "blockchain",
      params: [minHeight.toString(), maxHeight.toString()],
    });

    return this.rpcClient.call<NodeResponseBlockchainInfo>(request).then(handleResponse);
  }

  validators(height: number): Promise<NodeResponseValidators> {
    const request = makeRPCRequest({
      method: "validators",
      params: [height.toString()],
    });

    return this.rpcClient.call<NodeResponseValidators>(request).then(handleResponse);
  }

  tx(hash: string): Promise<NodeResponseTx> {
    const request = makeRPCRequest({
      method: "tx",
      params: [hash],
    });

    return this.rpcClient.call<NodeResponseTx>(request).then(handleResponse);
  }

  abciInfo(): Promise<NodeResponseABCIInfo> {
    const request = makeRPCRequest({
      method: "abci_info",
      params: [],
    });

    return this.rpcClient.call<NodeResponseABCIInfo>(request).then(handleResponse);
  }
  abciQuery(path: string, data = ""): Promise<NodeResponseABCIQuery> {
    const request = makeRPCRequest({
      method: "abci_query",
      params: [path, data, "0", false],
    });

    return this.rpcClient.call<NodeResponseABCIQuery>(request).then(handleResponse);
  }
  abciQueryAuthAccount(address: string): Promise<NodeResponseABCIQuery> {
    const path = "auth/accounts/" + address;

    return this.abciQuery(path);
  }
  abciQueryBankBalances(address: string): Promise<NodeResponseABCIQuery> {
    const path = "bank/balances/" + address;

    return this.abciQuery(path);
  }

  abciQueryVMStorageDeposit(realmPath: string) {
    const path = "vm/qstorage";

    const request = makeRPCRequest({
      method: "abci_query",
      params: [path, prepareVMABCIQuery([realmPath]), "0", false],
    });

    return this.rpcClient.call<NodeResponseABCIQuery>(request).then(handleResponse);
  }

  abciQueryVMStoragePrice() {
    const path = "params/vm:p:storage_price";

    const request = makeRPCRequest({
      method: "abci_query",
      params: [path, "", "0", false],
    });

    return this.rpcClient.call<NodeResponseABCIQuery>(request).then(handleResponse);
  }

  abciQueryVMQueryFuncs(packagePath: string): Promise<NodeResponseABCIQuery> {
    const path = "vm/qfuncs";

    const request = makeRPCRequest({
      method: "abci_query",
      params: [path, prepareVMABCIQuery([packagePath]), "0", false],
    });

    return this.rpcClient.call<NodeResponseABCIQuery>(request).then(handleResponse);
  }

  abciQueryVMQueryFile(packagePath: string): Promise<NodeResponseABCIQuery> {
    const path = "vm/qfile";

    const request = makeRPCRequest({
      method: "abci_query",
      params: [path, prepareVMABCIQuery([packagePath]), "0", false],
    });

    return this.rpcClient.call<NodeResponseABCIQuery>(request).then(handleResponse);
  }

  abciQueryVMQueryRender(packagePath: string, data: string[]): Promise<NodeResponseABCIQuery> {
    const path = "vm/qrender";
    const paramQueryString = prepareVMABCIQueryWithSeparator([packagePath, ...data], ":");

    const request = makeRPCRequest({
      method: "abci_query",
      params: [path, paramQueryString, "0", false],
    });

    return this.rpcClient.call<NodeResponseABCIQuery>(request).then(handleResponse);
  }

  abciQueryVMQueryEvaluation(packagePath: string, funcName: string, args: (string | number)[]) {
    return this.abciQuery("vm/qeval", evalQueryData(packagePath, funcName, args));
  }

  async abciQueryVMQueryEvaluationJSON(packagePath: string, funcName: string, args: (string | number)[]) {
    // The 4.0.0 CommonJS entry omits the decoder.
    if (typeof decodeTypedValue !== "function") return null;
    const data = evalQueryData(packagePath, funcName, args);
    const response = await this.abciQuery("vm/qeval_json", data).catch(() => null);
    const base = response?.response?.ResponseBase;
    return base && base.Error == null && base.Data ? base.Data : null;
  }

  async queryTokenAmount(packagePath: string, funcName: string, args: string[]): Promise<string | null> {
    const data = await this.abciQueryVMQueryEvaluationJSON(packagePath, funcName, args);
    if (data !== null) {
      try {
        const result: EvalJSONResult = JSON.parse(extractStringFromResponse(data));
        if (result["@error"] || result.results.length !== 1) return null;
        const amount = decodeTypedValue(result.results[0]);
        if (typeof amount === "bigint" || typeof amount === "number") return amount.toString();
      } catch {
        // Types the decoder does not support go through the legacy path
      }
    }

    const response = await this.abciQueryVMQueryEvaluation(packagePath, funcName, args);
    const legacy = response.response.ResponseBase.Data;
    if (!legacy) return null;
    return /^\((-?\d+)\s/.exec(extractStringFromResponse(legacy))?.[1] ?? "0";
  }
}
