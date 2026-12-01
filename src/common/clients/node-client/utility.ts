import { decodeTypedValue } from "@gnolang/gno-js-client";
import type { NodeClient } from "./types";

export const makeRPCUrl = (url: string) => {
  const isSSL = url.startsWith("https://") || url.startsWith("wss://");
  const urlData = url.split("://");
  const uri = urlData[urlData.length - 1];

  if (urlData.length < 2 || isSSL) {
    return {
      httpUrl: `https://${uri}`,
      wsUrl: `wss://${uri}`,
    };
  }

  return {
    httpUrl: `http://${uri}`,
    wsUrl: `ws://${uri}`,
  };
};

/**
 * Converts a string into base64 representation
 * @param {string} str the raw string
 */
export const stringToBase64 = (str: string): string => {
  const buffer = Buffer.from(str, "utf-8");

  return buffer.toString("base64");
};

/**
 * Prepares the VM ABCI query params by concatenating them
 * with characters separation and encoding them to base64
 * `evaluateExpression` uses the "." character to separate parameters.
 * `getRenderOutput` uses the ":" character to separate parameters.
 * @param {string[]} params the params for the ABCI call
 * @param {string} separator the separator for ABCI call parameters (default: "")
 */
export const prepareVMABCIQueryWithSeparator = (params: string[], separator: string): string => {
  if (params.length == 1) {
    return stringToBase64(params[0]);
  }

  return stringToBase64(params.join(separator));
};

/**
 * Prepares the VM ABCI query parameters by concatenating characters and encoding them with base64.
 * @param {string[]} params the params for the ABCI call
 */
export const prepareVMABCIQuery = (params: string[]): string => {
  return prepareVMABCIQueryWithSeparator(params, "");
};

/**
 * Prepare the VM ABCI `evaluateExpression` query parameters by concatenating them
 * with the "." character delimiter and encoding them with base64.
 * @param {string[]} params the params for the ABCI call
 */
export const prepareVMABCIEvaluateExpressionQuery = (params: string[]): string => {
  return prepareVMABCIQueryWithSeparator(params, ".");
};

/**
 * Prepare the VM ABCI `render` query parameters by concatenating them
 * with the ":" character delimiter and encoding them with base64.
 * @param {string[]} params the params for the ABCI call
 */
export const prepareVMABCIRenderQuery = (params: string[]): string => {
  return prepareVMABCIQueryWithSeparator(params, ":");
};

export const extractStringFromResponse = (abciData: string | null): string => {
  // Make sure the response is initialized
  if (!abciData) {
    throw new Error("ABCI response is not initialized");
  }

  // Extract the balances
  return Buffer.from(abciData, "base64").toString();
};

/** Reads a GRC20 amount such as BalanceOf or TotalSupply as an exact decimal string. */
export const queryTokenAmount = async (
  client: Pick<NodeClient, "abciQueryVMQueryEvaluationJSON" | "abciQueryVMQueryEvaluation">,
  packagePath: string,
  funcName: string,
  args: string[],
): Promise<string | null> => {
  const result = await client.abciQueryVMQueryEvaluationJSON(packagePath, funcName, args);
  if (result) {
    if (result["@error"] || result.results.length !== 1) return null;
    try {
      const amount = decodeTypedValue(result.results[0]);
      if (typeof amount === "bigint" || typeof amount === "number") return amount.toString();
    } catch {
      // Types the decoder does not support go through the legacy path
    }
  }

  const legacy = (await client.abciQueryVMQueryEvaluation(packagePath, funcName, args)).response.ResponseBase.Data;
  if (!legacy) return null;
  return /^\((-?\d+)\s/.exec(extractStringFromResponse(legacy))?.[1] ?? "0";
};
