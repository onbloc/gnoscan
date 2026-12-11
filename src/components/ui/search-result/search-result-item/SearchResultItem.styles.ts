import styled from "styled-components";

import mixins from "@/styles/mixins";
import { FitContentSpan } from "../../detail-page-common-styles";

export const List = styled.li`
  ${mixins.flexbox("row", "center", "flex-start")};
  width: 100%;
  border-radius: 4px;
  padding: 6px 10px;
  cursor: pointer;
  &[data-active] {
    background-color: ${({ theme }) => theme.colors.dimmed50};
  }
`;

export const FitContentAStyle = styled(FitContentSpan)`
  ${mixins.flexbox("row", "center", "center")}
`;

// Keep the minimum address width in one place: the address never shrinks below it, and the name gets the rest.
const ADDRESS_MIN_WIDTH = "8ch";

// The address shrinks first so the trailing "(username | label)" stays visible in a narrow dropdown.
export const AccountAddress = styled.span`
  flex: 0 1 auto;
  min-width: ${ADDRESS_MIN_WIDTH};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const AccountName = styled.span`
  flex: 0 0 auto;
  max-width: calc(100% - ${ADDRESS_MIN_WIDTH});
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: pre;
`;
