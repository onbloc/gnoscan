import { NodeRPCClient } from "./node-rpc-client";
import type { NodeResponseABCIQuery } from "./types";
import { queryTokenAmount, stringToBase64 } from "./utility";
import { ChainRepository } from "@/repositories/chain-repository/chain-repository";

// The 4.0.0 CommonJS entry omits the typed value decoder.
jest.mock("@gnolang/gno-js-client", () =>
  jest.requireActual("node:process").getBuiltinModule("module").createRequire(__filename)(
    "../../../../node_modules/@gnolang/gno-js-client/dist/provider/utility/typed-value.mjs",
  ),
);

function response(text: string, Error: unknown = null) {
  return { response: { ResponseBase: { Data: stringToBase64(text), Error } } } as NodeResponseABCIQuery;
}

it.each(["-9007199254740993", "9007199254740995"])("decodes the exact token amount %s", async expected => {
  const client = new NodeRPCClient("http://localhost");
  const bytes = Buffer.alloc(8);
  bytes.writeBigInt64LE(BigInt(expected));
  const result = { T: { "@type": "/gno.PrimitiveType", value: "1024" }, N: bytes.toString("base64") };
  jest.spyOn(client, "abciQuery").mockResolvedValue(response(JSON.stringify({ results: [result] })));
  expect(await queryTokenAmount(client, "realm", "TotalSupply", [])).toBe(expected);
});

it("retries an unknown query with the same quoted expression", async () => {
  const client = new NodeRPCClient("http://localhost");
  const query = jest
    .spyOn(client, "abciQuery")
    .mockResolvedValueOnce(response("", { "@type": "/std.UnknownRequestError" }))
    .mockResolvedValueOnce(response("(-9007199254740993 int64)"));
  const address = 'a"b\\c';
  expect(await queryTokenAmount(client, "realm", "BalanceOf", [address])).toBe("-9007199254740993");
  const data = stringToBase64(`realm.BalanceOf(${JSON.stringify(address)})`);
  expect(query.mock.calls).toEqual([
    ["vm/qeval_json", data],
    ["vm/qeval", data],
  ]);
});

it("reads a storage price with a path denom", async () => {
  const client = new NodeRPCClient("http://localhost");
  jest.spyOn(client, "abciQueryVMStoragePrice").mockResolvedValue(response('"100ibc/asset:one"'));
  expect(await new ChainRepository(client).getStoragePrice()).toEqual({ value: "100", denom: "ibc/asset:one" });
});

it("reads a small integer token amount", async () => {
  const client = new NodeRPCClient("http://localhost");
  const result = {
    T: { "@type": "/gno.PrimitiveType", value: "32768" },
    N: Buffer.from([7, 0, 0, 0, 0, 0, 0, 0]).toString("base64"),
  };
  jest.spyOn(client, "abciQuery").mockResolvedValue(response(JSON.stringify({ results: [result] })));
  expect(await queryTokenAmount(client, "realm", "TotalSupply", [])).toBe("7");
});

it("falls back to qeval when the decoder does not support the result type", async () => {
  const client = new NodeRPCClient("http://localhost");
  const result = { T: { "@type": "/gno.DeclaredType", PkgPath: "realm", Name: "Amount" }, N: "AQAAAAAAAAA=" };
  const query = jest
    .spyOn(client, "abciQuery")
    .mockResolvedValueOnce(response(JSON.stringify({ results: [result] })))
    .mockResolvedValueOnce(response("(1 realm.Amount)"));
  expect(await queryTokenAmount(client, "realm", "TotalSupply", [])).toBe("1");
  expect(query).toHaveBeenLastCalledWith("vm/qeval", stringToBase64("realm.TotalSupply()"));
});

it("reads a zero storage price", async () => {
  const client = new NodeRPCClient("http://localhost");
  jest.spyOn(client, "abciQueryVMStoragePrice").mockResolvedValue(response('"0ugnot"'));
  expect(await new ChainRepository(client).getStoragePrice()).toEqual({ value: "0", denom: "ugnot" });
});

it("stays on qeval after the node reports qeval_json as unknown", async () => {
  const client = new NodeRPCClient("http://localhost");
  const query = jest
    .spyOn(client, "abciQuery")
    .mockResolvedValueOnce(response("", { "@type": "/std.UnknownRequestError" }))
    .mockResolvedValue(response("(5 int64)"));
  await queryTokenAmount(client, "realm", "TotalSupply", []);
  expect(await queryTokenAmount(client, "realm", "TotalSupply", [])).toBe("5");
  expect(query.mock.calls.map(([path]) => path)).toEqual(["vm/qeval_json", "vm/qeval", "vm/qeval"]);
});
