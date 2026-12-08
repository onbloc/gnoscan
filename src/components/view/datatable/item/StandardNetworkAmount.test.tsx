import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ThemeProvider } from "styled-components";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { QUERY_KEY } from "@/common/react-query/query-keys";
import theme from "@/styles/theme";
import type { Amount } from "@/types/data-type";
import { StandardNetworkAmount } from "./StandardNetworkAmount";

const DENOM = "gno.land/r/demo/token";
const mockTokenRepository = { getTokenMetaByPath: jest.fn() };
let mockHasTokenRepository = true;

jest.mock("@/common/hooks/provider/use-service-provider", () => ({
  useServiceProvider: () => ({ apiTokenRepository: mockHasTokenRepository ? mockTokenRepository : null }),
}));
jest.mock("@/common/hooks/provider/use-network-provider", () => ({
  useNetworkProvider: () => ({ currentNetwork: { chainId: "test-chain" } }),
}));

beforeEach(() => {
  mockHasTokenRepository = true;
});

function renderAmount(data?: Amount, client = new QueryClient()) {
  try {
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <ThemeProvider theme={{ colors: theme.lightTheme, fonts: theme.fonts, device: theme.device }}>
          <StandardNetworkAmount data={data} />
        </ThemeProvider>
      </QueryClientProvider>,
    ).replace(/<[^>]*>/g, "");
  } finally {
    client.clear();
  }
}

it("shows a dash for zero transfers even while token metadata is loading", () => {
  for (const value of ["0", "0.000000", "0e18"]) {
    expect(renderAmount({ value, denom: DENOM })).toBe("-");
  }
});

it.each(["", "  "])("shows a dash when the denomination is %j", denom => {
  expect(renderAmount({ value: "123", denom })).toBe("-");
});

it("shows a dash when the transaction has no amount", () => {
  expect(renderAmount()).toBe("-");
});

it("shows a dash for a zero amount without a denomination", () => {
  expect(renderAmount({ value: "0", denom: "" })).toBe("-");
});

it("shows a skeleton instead of the raw amount while token metadata is loading", () => {
  mockTokenRepository.getTokenMetaByPath.mockReturnValue(new Promise(() => undefined));

  expect(renderAmount({ value: "123", denom: DENOM })).toBe("");
});

it("keeps the known denomination visible when there is no token metadata repository", () => {
  mockHasTokenRepository = false;

  expect(renderAmount({ value: "123", denom: DENOM })).toBe(`123${DENOM}`);
});

it("does not hide a nonzero transfer when its display amount rounds to zero", () => {
  const client = new QueryClient();
  client.setQueryData(["test-chain", QUERY_KEY.getTokenMetaByPath, DENOM], {
    data: { symbol: "TOKEN", decimals: 7 },
  });

  expect(renderAmount({ value: "1", denom: DENOM }, client)).toBe("0.000000TOKEN");
});
