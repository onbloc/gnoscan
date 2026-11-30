import { decodeGovernanceTitle, estimateBlockTime, formatGovernanceNumber, formatTimeUntil } from "./governance-util";

it("preserves fractional voting power and omits trailing zeros", () => {
  expect(formatGovernanceNumber(1.666666)).toBe("1.67");
  expect(formatGovernanceNumber(0.833333)).toBe("0.83");
  expect(formatGovernanceNumber(42.7)).toBe("42.7");
  expect(formatGovernanceNumber(3)).toBe("3");
  expect(formatGovernanceNumber(0)).toBe("0");
});

it("decodes escaped title characters as text without recursively interpreting references", () => {
  expect(decodeGovernanceTitle("A &amp; B &lt;script&gt; &#x1F600; &#39;Q&#39;")).toBe("A & B <script> 😀 'Q'");
  expect(decodeGovernanceTitle("&amp;lt;b&amp;gt;")).toBe("&lt;b&gt;");
  expect(decodeGovernanceTitle("그대로 plain title")).toBe("그대로 plain title");
});

it("replaces invalid numeric character references without throwing or overflowing", () => {
  expect(decodeGovernanceTitle("&#x110000; &#55296; &#0; &#99999999999999999999999999999999;")).toBe("� � � �");
});

describe("estimateBlockTime", () => {
  const observedAt = Date.UTC(2026, 11, 1);

  it("adds the remaining blocks times the average block time to the observation time", () => {
    const estimate = estimateBlockTime({
      targetHeight: 1_501_500,
      currentHeight: 1_500_000,
      avgBlockTime: "3.50",
      observedAt,
    });
    expect(estimate?.remainingMs).toBe(1_500 * 3.5 * 1000);
    expect(estimate?.date.getTime()).toBe(observedAt + 1_500 * 3.5 * 1000);
  });

  it.each(["0.00", "0", "-1", "", "abc", "Infinity", "NaN"])("returns null for average block time %j", avgBlockTime => {
    expect(estimateBlockTime({ targetHeight: 200, currentHeight: 100, avgBlockTime, observedAt })).toBeNull();
  });

  it.each([Number.MAX_SAFE_INTEGER + 1, 1.5, Number.NaN])("returns null for a non-safe-integer height %p", height => {
    const base = { avgBlockTime: "3.5", observedAt };
    expect(estimateBlockTime({ ...base, targetHeight: height, currentHeight: 100 })).toBeNull();
    expect(estimateBlockTime({ ...base, targetHeight: 100, currentHeight: height })).toBeNull();
  });

  it("returns null when the estimate is outside the Date range", () => {
    expect(
      estimateBlockTime({ targetHeight: Number.MAX_SAFE_INTEGER, currentHeight: 0, avgBlockTime: "3.5", observedAt }),
    ).toBeNull();
  });
});

it.each([
  [0, "in less than a minute"],
  [59_999, "in less than a minute"],
  [60_000, "in 1 min"],
  [59 * 60_000, "in 59 mins"],
  [60 * 60_000, "in 1 hour"],
  [23 * 3_600_000 + 59 * 60_000, "in 23 hours"],
  [24 * 3_600_000, "in 1 day"],
  [3 * 86_400_000, "in 3 days"],
])("formats %i ms as %s", (milliseconds, text) => {
  expect(formatTimeUntil(milliseconds)).toBe(text);
});
