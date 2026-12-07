import { css } from "styled-components";

import { media } from "@/common/values/ui.constant";

// Below desktop a panel inside a card runs to the right edge of the card with a straight edge, so a table that
// scrolls sideways continues to the edge of the card instead of stopping at a line inside it.
export const openRightEdgeCss = css`
  ${media.NOT_DESKTOP} {
    width: calc(100% + var(--card-x));
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }
`;
