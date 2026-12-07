import { css } from "styled-components";

import { media } from "@/common/values/ui.constant";

// A title link must be able to shrink in a fixed width column, or its text cannot be cut short.
export const titleLinkCss = css`
  min-width: 0;
  max-width: 100%;
`;

// The columns have a fixed width below desktop, so a long title is cut short instead of wrapping.
export const mobileEllipsisCss = css`
  ${media.NOT_DESKTOP} {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

// "Name (SYMBOL)": the name is cut short below desktop and the symbol always stays visible.
export const tokenNameCss = css`
  .name {
    ${mobileEllipsisCss};
  }

  ${media.NOT_DESKTOP} {
    display: flex;
    gap: 4px;
    min-width: 0;

    .symbol {
      flex-shrink: 0;
      white-space: nowrap;
    }
  }
`;
