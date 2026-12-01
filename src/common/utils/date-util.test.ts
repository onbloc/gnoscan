import dayjs from "dayjs";

import { getDateDiff, getLocalDateString } from "./date-util";

describe("getLocalDateString", () => {
  it("does not invent a date for an absent update timestamp", () => {
    expect(getLocalDateString("")).toBe("-");
    expect(getLocalDateString(null)).toBe("-");
    expect(getLocalDateString(undefined)).toBe("-");
  });

  it.each(["2026-03-08T02:30:00", "2026-03-08T07:30:00", "2026-11-01T01:30:00", "2026-11-01T06:30:00"])(
    "formats the zone-less %s the same as its Z form, including across local DST changes",
    iso => {
      expect(getLocalDateString(iso)).toBe(getLocalDateString(`${iso}Z`));
    },
  );

  describe("with a clock in another season", () => {
    afterEach(() => jest.useRealTimers());

    it.each(["2026-01-15T12:00:00Z", "2026-07-15T12:00:00Z"])(
      "labels %s with the offset in effect at that instant, not at the current time",
      iso => {
        // Move "now" to the opposite season so a DST zone has a different current offset.
        const now = iso.includes("-01-") ? "2026-07-15T12:00:00Z" : "2026-01-15T12:00:00Z";
        jest.useFakeTimers().setSystemTime(new Date(now));
        const hours = -new Date(iso).getTimezoneOffset() / 60;
        const label = hours === 0 ? "UTC" : `UTC${hours > 0 ? "+" : "-"}${Math.abs(hours)}`;
        expect(getLocalDateString(iso)).toBe(`${dayjs(iso).format("YYYY-MM-DD HH:mm:ss")} (${label})`);
      },
    );

    it("treats a zone-less timestamp as UTC using the offset at that instant", () => {
      jest.useFakeTimers().setSystemTime(new Date("2026-01-15T12:00:00Z"));
      const local = dayjs(new Date("2026-07-15T12:00:00Z")).format("YYYY-MM-DD HH:mm:ss");
      expect(getLocalDateString("2026-07-15T12:00:00")).toMatch(new RegExp(`^${local} `));
    });
  });
});

describe("getDateDiff", () => {
  test("shows a time under a minute ago in short form", () => {
    expect(getDateDiff(new Date(Date.now() - 30 * 1000).toISOString())).toBe("≤ 1min");
    expect(getDateDiff(new Date(Date.now() - 5 * 60 * 1000).toISOString())).toBe("5 mins ago");
  });

  describe("across a local DST change", () => {
    afterEach(() => jest.useRealTimers());

    it.each(["2026-11-01T06:30:00", "2026-11-01T06:30:00Z", "2026-03-08T02:30:00", "2026-03-08T02:30:00Z"])(
      "measures %s as the real elapsed time",
      iso => {
        const target = new Date(iso.endsWith("Z") ? iso : `${iso}Z`);
        jest.useFakeTimers().setSystemTime(new Date(target.getTime() + 60 * 60 * 1000));
        expect(getDateDiff(iso)).toBe("1 hour ago");
      },
    );

    it.each([
      [23, "23 hours ago"],
      [24, "1 day ago"],
      [24.5, "1 day ago"],
      [25, "1 day ago"],
      [47, "1 day ago"],
      [48, "2 days ago"],
    ])("keeps the hour and day ranges contiguous at %s elapsed hours after the fall change", (hours, text) => {
      const target = new Date("2026-10-31T12:00:00Z");
      jest.useFakeTimers().setSystemTime(new Date(target.getTime() + hours * 60 * 60 * 1000));
      expect(getDateDiff("2026-10-31T12:00:00")).toBe(text);
    });
  });
});
