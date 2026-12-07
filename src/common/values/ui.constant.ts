import { ValuesType } from "utility-types";

export const EVENT_TABLE_PAGE_SIZE = 20;

export const DEVICE_TYPE = {
  DESKTOP: "desktop",
  TABLET: "tablet",
  MOBILE: "mobile",
} as const;

export type DEVICE_TYPE = ValuesType<typeof DEVICE_TYPE>;

export const DEVICE_SIZE_THRESHOLDS = {
  DESKTOP: 1280,
  TABLET: 768,
  MOBILE: 320,
};

export const media = {
  DESKTOP: `@media (min-width: ${DEVICE_SIZE_THRESHOLDS.DESKTOP}px)`,
  TABLET: `@media (min-width: ${DEVICE_SIZE_THRESHOLDS.TABLET}px) and (max-width: ${
    DEVICE_SIZE_THRESHOLDS.DESKTOP - 1
  }px)`,
  MOBILE: `@media (max-width: ${DEVICE_SIZE_THRESHOLDS.TABLET - 1}px)`,
  NOT_DESKTOP: `@media (max-width: ${DEVICE_SIZE_THRESHOLDS.DESKTOP - 1}px)`,
  NOT_MOBILE: `@media (min-width: ${DEVICE_SIZE_THRESHOLDS.TABLET}px)`,
};

// A grid whose rows share the column tracks of the table needs subgrid; other browsers keep the fixed width layout.
export const supports = {
  SUBGRID: "@supports (grid-template-columns: subgrid)",
};
