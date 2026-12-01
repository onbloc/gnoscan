import unescape from "lodash/unescape";

const numberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export const formatGovernanceNumber = (value: number): string => numberFormatter.format(value);

// Decode references as text, never as markup.
export const decodeGovernanceTitle = (title: string): string =>
  title.replace(/&(?:#(x[0-9a-f]+|[0-9]+)|amp|lt|gt|quot|apos|#39|nbsp);/gi, entity => {
    if (entity.toLowerCase() === "&nbsp;") return "\u00a0";
    if (entity.toLowerCase() === "&apos;") return "'";
    if (!entity.startsWith("&#")) return unescape(entity);
    const raw = entity.slice(2, -1);
    const point = raw[0].toLowerCase() === "x" ? parseInt(raw.slice(1), 16) : Number(raw);
    return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff)
      ? String.fromCodePoint(point)
      : "\ufffd";
  });

/**
 * Estimates when a block height is reached: blockTime (ms, the timestamp of currentHeight's block) plus remaining
 * blocks times the average block time (seconds). Null when an input is unusable, the result is not a valid Date,
 * or the estimate is not after `now` (the chain stalled or is behind schedule).
 */
export const estimateBlockTime = ({
  targetHeight,
  currentHeight,
  avgBlockTime,
  blockTime,
  now,
}: {
  targetHeight: number;
  currentHeight: number;
  avgBlockTime: string;
  blockTime: number;
  now: number;
}): { date: Date; remainingMs: number } | null => {
  const seconds = Number(avgBlockTime);
  if (!Number.isSafeInteger(targetHeight) || !Number.isSafeInteger(currentHeight)) return null;
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  const date = new Date(blockTime + (targetHeight - currentHeight) * seconds * 1000);
  const remainingMs = date.getTime() - now;
  return remainingMs > 0 ? { date, remainingMs } : null;
};

const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;

/** Coarse "in N units" text for a future duration. */
export const formatTimeUntil = (milliseconds: number): string => {
  const minutes = Math.floor(milliseconds / 60_000);
  if (minutes < 1) return "in less than a minute";
  if (minutes < 60) return `in ${plural(minutes, "min")}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `in ${plural(hours, "hour")}`;
  return `in ${plural(Math.floor(hours / 24), "day")}`;
};
