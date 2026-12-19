import { getTransactionErrorMessage, decodeTransaction, makeTransactionMessageInfo } from "./transaction.utility";

// Runs the real @gnolang protobuf decoders against a fixed wire payload, so a change in their
// decoding breaks this test. The package entry points pull in ESM only dependencies (uuid,
// @noble/hashes) that jest can't parse, so the modules holding Tx and decodeTxMessages are loaded
// directly from dist. If a client upgrade moves them, update these paths.
jest.mock("@gnolang/tm2-js-client", () => ({
  stdErrors: jest.requireActual("../../../node_modules/@gnolang/tm2-js-client/dist/provider/errors/std.cjs").stdErrors,
  Tx: jest.requireActual("../../../node_modules/@gnolang/tm2-js-client/dist/proto/tm2/tx.cjs").Tx,
  base64ToUint8Array: (b64: string) => Uint8Array.from(Buffer.from(b64, "base64")),
  uint8ArrayToBase64: (bytes: Uint8Array) => Buffer.from(bytes).toString("base64"),
}));
jest.mock("@gnolang/gno-js-client", () =>
  jest.requireActual("../../../node_modules/@gnolang/gno-js-client/dist/wallet/utility/utility.cjs"),
);
jest.mock("@/common/hooks/common/use-token-meta", () => ({ GNOTToken: { denom: "ugnot" } }));

// Tx with /vm.m_call, /vm.m_enable_pkg and /vm.m_reject_pkg messages, a 2000000 gas / 1000ugnot fee,
// one signature with session_addr "g1session" and memo "fixture". Message addresses must be valid
// bech32 (gno-js-client >= 4.1 rejects invalid ones).
const FIXTURE_TX =
  "ClYKCi92bS5tX2NhbGwSSAooZzFxeXFzenFncHF5cXN6cWdwcXlxc3pxZ3BxeXFzenFncHAwYWF2YyITZ25vLmxhbmQvci9kZW1vL2ZvbyoEQnVtcDIBMQpfChAvdm0ubV9lbmFibGVfcGtnEksKKGcxcWdwcXlxc3pxZ3BxeXFzenFncHF5cXN6cWdwcXlxc3pzdG1jOHcSE2duby5sYW5kL3IvZGVtby9mb28aBmFiYzEyMyCAiQ8KUwoQL3ZtLm1fcmVqZWN0X3BrZxI/CihnMXF2cHN4cWNycXZwc3hxY3JxdnBzeHFjcnF2cHN4cWNyM202ZWQwEhNnbm8ubGFuZC9yL2RlbW8vYmFyEhAIgJL0ARIJMTAwMHVnbm90GhASAwECAxoJZzFzZXNzaW9uIgdmaXh0dXJl";

describe("decodeTransaction with a real protobuf fixture", () => {
  const decoded = decodeTransaction(FIXTURE_TX);

  it("decodes every message into an amino-style object", () => {
    expect(decoded.messages).toEqual([
      {
        "@type": "/vm.m_call",
        caller: "g1qyqszqgpqyqszqgpqyqszqgpqyqszqgpp0aavc",
        send: "",
        max_deposit: "",
        pkg_path: "gno.land/r/demo/foo",
        func: "Bump",
        args: ["1"],
      },
      {
        "@type": "/vm.m_enable_pkg",
        approver: "g1qgpqyqszqgpqyqszqgpqyqszqgpqyqszstmc8w",
        pkg_path: "gno.land/r/demo/foo",
        pkg_hash: "abc123",
        pkg_height: "123456",
      },
      {
        "@type": "/vm.m_reject_pkg",
        sender: "g1qvpsxqcrqvpsxqcrqvpsxqcrqvpsxqcr3m6ed0",
        pkg_path: "gno.land/r/demo/bar",
      },
    ]);
  });

  it("decodes the fee, memo, hash and signature session_addr", () => {
    expect(decoded.fee).toEqual({ gas_wanted: BigInt(2000000), gas_fee: "1000ugnot" });
    expect(decoded.memo).toBe("fixture");
    expect(decoded.hash).toBe("dLOBXeCUcPOBBhfLVmIXvX7Qq2P9bcKVMgRDXLpzNqI=");
    expect(decoded.signatures).toHaveLength(1);
    expect(decoded.signatures[0].session_addr).toBe("g1session");
  });

  it("feeds the package approval messages into makeTransactionMessageInfo", () => {
    expect(makeTransactionMessageInfo(decoded.messages[1])).toMatchObject({
      packagePath: "gno.land/r/demo/foo",
      functionName: "EnablePkg",
      from: "g1qgpqyqszqgpqyqszqgpqyqszqgpqyqszstmc8w",
    });
    expect(makeTransactionMessageInfo(decoded.messages[2])).toMatchObject({
      packagePath: "gno.land/r/demo/bar",
      functionName: "RejectPkg",
      from: "g1qvpsxqcrqvpsxqcrqvpsxqcrqvpsxqcr3m6ed0",
    });
  });
});

it("shows standard error messages and preserves unknown types", () => {
  expect(getTransactionErrorMessage("/std.OutOfGasError")).toBe("out of gas error");
  expect(getTransactionErrorMessage("/vm.CustomError")).toBe("/vm.CustomError");
});
