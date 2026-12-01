import type { RealmStorage } from "@gnolang/gno-js-client";
import { extractStringFromResponse } from "@/common/clients/node-client/utility";

export function parseRealmStorage(data: string): RealmStorage | null {
  if (!data) return null;
  const match = /^storage: ([0-9]+), deposit: ([0-9]+)$/.exec(extractStringFromResponse(data));
  return match ? { storage: BigInt(match[1]), deposit: BigInt(match[2]) } : null;
}
