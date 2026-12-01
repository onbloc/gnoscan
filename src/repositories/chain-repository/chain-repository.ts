import { parseABCI, parseSignCoin } from "@gnolang/tm2-js-client";

import { NodeRPCClient } from "@/common/clients/node-client";
import { IChainRepository, TokenSupplyInfo, ValidatorInfo } from "./types";

import { CommonError } from "@/common/errors";
import { ChainType } from "@/common/values/constant-value";
import { Amount } from "@/types";
import ValidatorGnoland1Data from "../../assets/meta/gnoland1/validators.json";
import ValidatorStagingData from "../../assets/meta/staging/validators.json";

export class ChainRepository implements IChainRepository {
  constructor(private nodeRPCClient: NodeRPCClient | null) {}

  async getTokenSupply(): Promise<TokenSupplyInfo> {
    return {
      totalSupplyAmount: 1_000_000_000_000_000,
      airdropSupplyAmount: 700_000_000_000_000,
      airdropHolder: 656_740,
    };
  }

  async getValidators(height: number): Promise<string[]> {
    if (!this.nodeRPCClient) {
      return [];
    }

    return this.nodeRPCClient.validators(height).then(response => response.validators.map(v => v.address));
  }

  async getValidatorInfos(chainId: string): Promise<ValidatorInfo[]> {
    if (chainId === ChainType.STAGING) {
      return ValidatorStagingData;
    }
    if (chainId === ChainType.GNOLAND) {
      return ValidatorGnoland1Data;
    }
    return [];
  }

  async getStoragePrice(): Promise<Amount | null> {
    if (!this.nodeRPCClient) {
      throw new CommonError("FAILED_INITIALIZE_PROVIDER", "NodeRPCClient");
    }

    const response = await this.nodeRPCClient.abciQueryVMStoragePrice().catch(() => null);
    if (!response || !response?.response?.ResponseBase?.Data) {
      return null;
    }

    try {
      const rawResult = parseABCI(response.response.ResponseBase.Data);

      if (typeof rawResult !== "string") {
        return null;
      }

      // parseSignCoin drops zero amounts, so read a zero price directly
      const zero = /^0+([a-zA-Z][a-zA-Z0-9/:._-]*)$/.exec(rawResult);
      if (zero) return { value: "0", denom: zero[1] };

      const coin = parseSignCoin(rawResult)[0];
      return coin ? { value: coin.amount, denom: coin.denom } : null;
    } catch {
      return null;
    }
  }
}
