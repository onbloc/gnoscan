import { parseRealmStorage } from "./storage-deposit-util";
import { stringToBase64 } from "@/common/clients/node-client/utility";

it("keeps both uint64 storage values exact", () => {
  expect(parseRealmStorage(stringToBase64("storage: 9007199254740993, deposit: 18446744073709551615"))).toEqual({
    storage: BigInt("9007199254740993"),
    deposit: BigInt("18446744073709551615"),
  });
});

it.each(["", "storage: 1", "storage: -1, deposit: 2", "storage: 1, deposit: 2ugnot"])("rejects %j", raw => {
  expect(parseRealmStorage(stringToBase64(raw))).toBeNull();
});
