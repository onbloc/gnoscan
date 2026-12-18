import {
  formatTokenDecimal,
  resolveTokenMeta,
  findByTokenKey,
  parseTokenKey,
  isWugnotPackagePath,
  isNftStandardPackage,
  stripGnoLandPrefix,
  makeTokenPath,
  getTokenKeyFromRoutePath,
} from "./token.utility";

describe("formatTokenDecimal", () => {
  describe("when handling valid number inputs", () => {
    it("should correctly format whole numbers", () => {
      // 1000000 / 10^6 = 1
      expect(formatTokenDecimal("1000000", 6)).toBe("1");
      expect(formatTokenDecimal(1000000, 6)).toBe("1");
    });

    it("should correctly format decimal numbers", () => {
      // 100000 / 10^6 = 0.1
      expect(formatTokenDecimal("100000", 6)).toBe("0.1");
      expect(formatTokenDecimal(100000, 6)).toBe("0.1");
    });

    it("should correctly format numbers with different decimal places", () => {
      // 1000000 / 10^4 = 100
      expect(formatTokenDecimal("1000000", 4)).toBe("100");
      expect(formatTokenDecimal(1000000, 4)).toBe("100");
    });

    it("should handle large numbers correctly", () => {
      // 1000000000000000000000000 / 10^6 = 1000000000000000000
      expect(formatTokenDecimal("1000000000000000000000000", 6)).toBe("1000000000000000000");
      expect(formatTokenDecimal(1000000000000000000000000, 6)).toBe("1000000000000000000");
    });
  });

  describe("when handling edge cases", () => {
    it("should handle null, undefined and empty string", () => {
      // @ts-expect-error null is not assignable to string | number
      expect(formatTokenDecimal(null)).toBe("0");
      // @ts-expect-error undefined is not assignable to string | number
      expect(formatTokenDecimal(undefined)).toBe("0");
      // @ts-expect-error "" is not assignable to string | number
      expect(formatTokenDecimal("")).toBe("0");
    });

    it("should handle edge cases for decimals parameter", () => {
      // @ts-expect-error undefined is not assignable to string | number
      expect(formatTokenDecimal("1000000", undefined)).toBe("1000000");

      // @ts-expect-error null is not assignable to number
      expect(formatTokenDecimal("1000000", null)).toBe("1000000");

      // @ts-expect-error empty string is not assignable to number
      expect(formatTokenDecimal("1000000", "")).toBe("1000000");

      // @ts-expect-error invalid string is not assignable to number
      expect(formatTokenDecimal("1000000", "invalid")).toBe("1000000");

      // @ts-expect-error string is not assignable to number
      expect(formatTokenDecimal("1000000", "6")).toBe("1");
    });

    it("should handle zero values", () => {
      expect(formatTokenDecimal("0", 6)).toBe("0");
      expect(formatTokenDecimal(0, 6)).toBe("0");
    });

    it("should handle very small numbers", () => {
      expect(formatTokenDecimal("1", 6)).toBe("0.000001");
      expect(formatTokenDecimal(1, 6)).toBe("0.000001");
    });

    it("should handle invalid inputs", () => {
      expect(formatTokenDecimal("invalid", 6)).toBe("0");
      expect(formatTokenDecimal(NaN, 6)).toBe("0");
      expect(formatTokenDecimal(Infinity, 6)).toBe("0");
      expect(formatTokenDecimal("1,000,000", 6)).toBe("0");
    });

    it("should handle negative numbers", () => {
      expect(formatTokenDecimal("-1000000", 6)).toBe("-1");
      expect(formatTokenDecimal(-1000000, 6)).toBe("-1");

      expect(formatTokenDecimal("-100000", 6)).toBe("-0.1");
      expect(formatTokenDecimal(-100000, 6)).toBe("-0.1");
    });

    it("should handle whitespace in string inputs", () => {
      expect(formatTokenDecimal(" 1000000 ", 6)).toBe("1");
      expect(formatTokenDecimal("\t1000000\n", 6)).toBe("1");
      expect(formatTokenDecimal("   ", 6)).toBe("0");
    });

    it("should handle decimal inputs", () => {
      expect(formatTokenDecimal("1000000.0", 6)).toBe("1");
      expect(formatTokenDecimal("1000000.000", 6)).toBe("1");
      expect(formatTokenDecimal("1.5e6", 6)).toBe("1.5");
    });

    it("should handle extreme decimal places", () => {
      expect(formatTokenDecimal("1", 20)).toBe("0.00000000000000000001");
      expect(formatTokenDecimal("1", 0)).toBe("1");
    });
  });
});

describe("stripGnoLandPrefix", () => {
  it("should strip the gno.land/ prefix", () => {
    expect(stripGnoLandPrefix("gno.land/r/gnoswap/emission")).toBe("r/gnoswap/emission");
  });

  it("should return the original path when there is no gno.land/ prefix", () => {
    expect(stripGnoLandPrefix("r/gnoswap/emission")).toBe("r/gnoswap/emission");
  });

  it("should return the original value for empty string", () => {
    expect(stripGnoLandPrefix("")).toBe("");
  });

  it("should return the original value for null/undefined input", () => {
    // @ts-expect-error stripGnoLandPrefix expects string type
    expect(stripGnoLandPrefix(null)).toBe(null);
    // @ts-expect-error stripGnoLandPrefix expects string type
    expect(stripGnoLandPrefix(undefined)).toBe(undefined);
  });
});

describe("resolveTokenMeta", () => {
  it("names the GNFT collection even though neither source has a symbol", () => {
    const fallback = { name: "", symbol: "", decimals: 0 };
    expect(resolveTokenMeta({}, "gno.land/r/gnoswap/gnft.GNFT.0000000", fallback).symbol).toBe("GNFT");
    expect(resolveTokenMeta({}, "gno.land/r/gnoswap/gnft", fallback).symbol).toBe("GNFT");
  });

  const fallback = { name: "Backend Name", symbol: "BKD", decimals: 6, image: "backend.png" };

  it("uses the resource entry (all fields) when the token key matches directly", () => {
    const resourceMap = {
      "gno.land/r/demo/token": { name: "Resource Name", symbol: "RSRC", decimals: 4, image: "resource.png" },
    };

    const result = resolveTokenMeta(resourceMap, "gno.land/r/demo/token", fallback);

    expect(result).toEqual({ name: "Resource Name", symbol: "RSRC", decimals: 4, image: "resource.png" });
  });

  it("matches after stripping a registry-symbol/tokenId suffix from the key", () => {
    const resourceMap = {
      "gno.land/r/demo/token": { name: "Resource Name", symbol: "RSRC", decimals: 4, image: "resource.png" },
    };

    const result = resolveTokenMeta(resourceMap, "gno.land/r/demo/token.RSRC.0000001", fallback);

    expect(result.name).toBe("Resource Name");
  });

  it("falls back entirely to the caller's data when there's no resource entry", () => {
    const result = resolveTokenMeta({}, "gno.land/r/unknown/token", fallback);

    expect(result).toEqual(fallback);
  });

  it("falls back to the caller's image when the resource entry has none", () => {
    const resourceMap = {
      "gno.land/r/demo/token": { name: "Resource Name", symbol: "RSRC", decimals: 4, image: undefined },
    };

    const result = resolveTokenMeta(resourceMap, "gno.land/r/demo/token", fallback);

    expect(result.image).toBe("backend.png");
  });

  it("never mixes fields from both sources - it's resource-all or fallback-all", () => {
    const resourceMap = {
      "gno.land/r/demo/token": { name: "Resource Name", symbol: "RSRC", decimals: 4, image: "resource.png" },
    };

    const hit = resolveTokenMeta(resourceMap, "gno.land/r/demo/token", fallback);
    const miss = resolveTokenMeta(resourceMap, "gno.land/r/other/token", fallback);

    expect(hit.decimals).toBe(4);
    expect(miss).toEqual(fallback);
  });

  it("overrides wugnot decimals to 6 even when the resource entry (also wrong) reports 0", () => {
    const resourceMap = {
      "gno.land/r/gnoland/wugnot": { name: "wrapped GNOT", symbol: "wugnot", decimals: 0, image: "wugnot.png" },
    };

    const result = resolveTokenMeta(resourceMap, "gno.land/r/gnoland/wugnot", fallback);

    expect(result.decimals).toBe(6);
    // Only decimals is hardcoded - name/symbol/image still come from the resource entry.
    expect(result.name).toBe("wrapped GNOT");
    expect(result.symbol).toBe("wugnot");
  });

  it("overrides wugnot decimals to 6 even with no resource entry at all (backend-only fallback)", () => {
    const backendFallback = { name: "wrapped GNOT", symbol: "wugnot", decimals: 0, image: undefined };

    const result = resolveTokenMeta({}, "gno.land/r/gnoland/wugnot.wugnot.0000001", backendFallback);

    expect(result.decimals).toBe(6);
  });

  it("does not touch decimals for a different token, even one that also happens to report 0", () => {
    const result = resolveTokenMeta({}, "gno.land/r/other/token", { ...fallback, decimals: 0 });

    expect(result.decimals).toBe(0);
  });
});

describe("parseTokenKey", () => {
  it("splits a tokenId into packagePath, symbol and token path", () => {
    expect(parseTokenKey("gno.land/r/demo/pad.GDOG.0000002")).toEqual({
      packagePath: "gno.land/r/demo/pad",
      symbol: "GDOG",
      tokenPath: "gno.land/r/demo/pad.GDOG",
    });
  });

  it("parses a token path and a bare packagePath", () => {
    expect(parseTokenKey("gno.land/r/demo/pad.GDOG").symbol).toBe("GDOG");
    expect(parseTokenKey("gno.land/r/demo/pad")).toEqual({
      packagePath: "gno.land/r/demo/pad",
      symbol: "",
      tokenPath: "gno.land/r/demo/pad",
    });
  });

  it("keeps a native denom as-is", () => {
    expect(parseTokenKey("ugnot")).toEqual({ packagePath: "ugnot", symbol: "", tokenPath: "ugnot" });
  });
});

describe("findByTokenKey", () => {
  const FACTORY = "gno.land/r/demo/defi/grc20factory";
  const perun = { name: "Perun", symbol: "PERUN", decimals: 6, image: "perun.svg", tokenPath: `${FACTORY}.PERUN` };
  // Mirrors useTokenResourceMeta: keyed by both pkg_path and token_path.
  const resourceMap = { [FACTORY]: perun, [`${FACTORY}.PERUN`]: perun };

  it("matches a token by tokenId, token path or bare packagePath", () => {
    expect(findByTokenKey(resourceMap, `${FACTORY}.PERUN.0000001`)).toBe(perun);
    expect(findByTokenKey(resourceMap, `${FACTORY}.PERUN`)).toBe(perun);
    expect(findByTokenKey(resourceMap, FACTORY)).toBe(perun);
  });

  it("does not match another token hosted by the same realm", () => {
    expect(findByTokenKey(resourceMap, `${FACTORY}.MOULTEST.0000002`)).toBeUndefined();
    expect(findByTokenKey(resourceMap, `${FACTORY}.MOULTEST`)).toBeUndefined();
  });

  it("falls back to the packagePath entry of the same token, ignoring symbol case", () => {
    expect(findByTokenKey({ [FACTORY]: perun }, `${FACTORY}.perun.0000001`)).toBe(perun);
  });

  it("compares by symbol when the entry has no token path", () => {
    const gdog = { symbol: "GDOG", decimals: 0 };
    const map = { "gno.land/r/demo/pad": gdog };

    expect(findByTokenKey(map, "gno.land/r/demo/pad.GDOG")).toBe(gdog);
    expect(findByTokenKey(map, "gno.land/r/demo/pad.DABUTT")).toBeUndefined();
  });

  it("returns undefined for an empty key", () => {
    expect(findByTokenKey(resourceMap, "")).toBeUndefined();
  });

  it("keeps the backend meta for the other factory token in resolveTokenMeta", () => {
    const fallback = { name: "moultest", symbol: "MOULTEST", decimals: 6, image: undefined };

    expect(resolveTokenMeta(resourceMap, `${FACTORY}.MOULTEST.0000002`, fallback)).toEqual(fallback);
  });
});

describe("isWugnotPackagePath", () => {
  it("matches the bare wugnot package path", () => {
    expect(isWugnotPackagePath("gno.land/r/gnoland/wugnot")).toBe(true);
  });

  it("matches a registry-keyed wugnot denom (packagePath.symbol)", () => {
    expect(isWugnotPackagePath("gno.land/r/gnoland/wugnot.wugnot")).toBe(true);
  });

  it("matches a helper-routed wugnot denom with a numeric tokenId suffix", () => {
    expect(isWugnotPackagePath("gno.land/r/gnoland/wugnot.wugnot.1234567")).toBe(true);
  });

  it("does not match a different token", () => {
    expect(isWugnotPackagePath("gno.land/r/gnoswap/gns.GNS")).toBe(false);
  });
});

describe("isNftStandardPackage", () => {
  it.each(["gno.land/p/nt/grc721", "gno.land/p/nt/grc721/v0", "gno.land/p/nt/grc721/v12"])("accepts %s", path => {
    expect(isNftStandardPackage(path)).toBe(true);
  });

  it.each([
    "gno.land/r/gnoswap/gnft",
    "gno.land/p/demo/grc/grc721",
    "gno.land/p/nt/grc721x/v0",
    "gno.land/p/nt/grc721/v0/extra",
    "gno.land/p/nt/grc721/vX",
    "p/nt/grc721/v0",
    "",
    null,
    undefined,
  ])("rejects %s", path => {
    expect(isNftStandardPackage(path)).toBe(false);
  });
});

describe("makeTokenPath", () => {
  it("keeps a plain token key readable", () => {
    expect(makeTokenPath("gno.land/r/demo/foo20.FOO")).toBe("/tokens/gno.land/r/demo/foo20.FOO");
  });

  it("encodes the '#' of a multi-collection NFT token key so it stays in the path", () => {
    const path = makeTokenPath("gno.land/r/nym-sinopia000/sinopia/core#c/1.EBRU.0000001");
    expect(path).toBe("/tokens/gno.land/r/nym-sinopia000/sinopia/core%23c/1.EBRU.0000001");
    expect(new URL(path, "https://gnoscan.io").hash).toBe("");
  });

  it("encodes '?' and '%' so they are not read as a query or an escape", () => {
    expect(makeTokenPath("a?b%c")).toBe("/tokens/a%3Fb%25c");
  });
});

describe("getTokenKeyFromRoutePath", () => {
  it("joins the decoded catch-all segments into the token key", () => {
    expect(getTokenKeyFromRoutePath(["gno.land", "r", "nym-sinopia000", "sinopia", "core#c", "1.EBRU.0000001"])).toBe(
      "gno.land/r/nym-sinopia000/sinopia/core#c/1.EBRU.0000001",
    );
  });

  it("keeps a decoded '?' in the key", () => {
    expect(getTokenKeyFromRoutePath(["gno.land", "r", "demo", "foo20.A?B"])).toBe("gno.land/r/demo/foo20.A?B");
  });

  it("round-trips makeTokenPath through Next's route matcher, with a separate query string", () => {
    const key = "gno.land/r/demo/foo20.A?B";
    const { getRouteMatcher } = jest.requireActual("next/dist/shared/lib/router/utils/route-matcher");
    const { getRouteRegex } = jest.requireActual("next/dist/shared/lib/router/utils/route-regex");
    const { pathname, search } = new URL(`${makeTokenPath(key)}?chainId=test12`, "https://gnoscan.io");
    const params = getRouteMatcher(getRouteRegex("/tokens/[...path]"))(pathname);
    expect(search).toBe("?chainId=test12");
    expect(getTokenKeyFromRoutePath(params.path)).toBe(key);
  });

  it("is empty without a path", () => {
    expect(getTokenKeyFromRoutePath(undefined)).toBe("");
  });
});
