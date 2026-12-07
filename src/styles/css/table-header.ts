import { css } from "styled-components";

import { media } from "@/common/values/ui.constant";

// The header cells of the tables are a step smaller than the data below desktop.
export const mobileTableHeaderFontCss = css`
  ${media.NOT_DESKTOP} {
    font-size: 13px;
    line-height: 18px;
  }
`;
