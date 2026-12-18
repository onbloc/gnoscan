import styled from "styled-components";

/** Single-line text cut short with "..." inside its cell; the full value is the hover title. */
export const EllipsisText = ({ children }: { children: string }) => <Ellipsis title={children}>{children}</Ellipsis>;

const Ellipsis = styled.span`
  display: block;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
