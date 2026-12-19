import mixins from "@/styles/mixins";
import styled from "styled-components";
import { media } from "@/common/values/ui.constant";

interface StyleProps {
  multipleBadgeGap?: string;
}

export const DetailsContainer = styled.div<StyleProps>`
  ${mixins.flexbox("column", "flex-start", "space-between")};
  background-color: ${({ theme }) => theme.colors.base};
  padding: 16px var(--card-x);
  border-radius: 10px;
  width: 100%;

  ${media.DESKTOP} {
    padding: 24px;
  }

  .tab-area {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 24px;
    flex: 1 1 auto;
    min-width: 0;

    @media (max-width: 1279px) {
      overflow-x: auto;
      /* Room for the tab focus ring, which the scrolling would otherwise clip. Margins keep the layout. */
      padding: 4px;
      margin: -4px;

      &::-webkit-scrollbar {
        width: 0px;
        height: 0px;
        display: none;
      }
    }

    .tab-item {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 10px;
      justify-content: center;
      cursor: pointer;

      @media (max-width: 1279px) {
        flex-shrink: 0;
      }

      .badge {
        ${mixins.flexbox("row", "center", "center")};
        width: fit-content;
        min-width: 28px;
        height: 28px;
        padding: 0 8px;
        border-radius: 14px;
        background-color: ${({ theme }) => theme.colors.surface};

        ${media.NOT_DESKTOP} {
          min-width: 24px;
          height: 24px;
        }
      }
    }
  }
`;

export const DLWrap = styled.dl<StyleProps>`
  ${mixins.flexbox("column", "flex-start", "center")};
  padding: 12px 0px;
  width: 100%;
  color: ${({ theme }) => theme.colors.primary};
  &:not(:first-of-type) {
    border-top: 1px solid ${({ theme }) => theme.colors.dimmed100};
  }
  &:first-of-type {
    padding-top: 0px;
  }
  &:last-of-type {
    padding-bottom: 0px;
  }
  &.top-aligned {
    align-items: flex-start;

    dt {
      padding-top: 4px;
    }
  }
  &.multiple-badges {
    padding-top: 12px;
    .badge {
      margin-top: 12px;
    }
  }
  dt {
    color: ${({ theme }) => theme.colors.tertiary};
    width: 100%;
    ${({ theme }) => theme.fonts.p4};
  }
  dd {
    ${({ theme }) => theme.fonts.p4};
    width: 100%;
    /* Lets a long value shrink to the row so its text can be cut short instead of squeezing the label. */
    min-width: 0;
    display: block;

    &.path-wrapper {
      display: flex;
      flex-direction: row;
      gap: 15px;
      margin-top: 12px;

      > .badge {
        margin-top: 0;
      }

      @media (max-width: 767px) {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;

        > .badge:first-child {
          margin: 0;
          width: fit-content;
          max-width: 100%;
          min-width: 0;
        }

        > .badge:not(:first-child),
        > a,
        > button {
          margin: 0;
          width: fit-content;
          max-width: 100%;
        }
      }
    }

    &.files-wrapper {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 16px;
      min-width: 0;
    }
  }

  .badge {
    height: auto;

    .multi-line {
      word-break: break-all;
      white-space: pre-line;
    }
  }

  ${media.DESKTOP} {
    ${mixins.flexbox("row", "center", "flex-start")};
    padding: 18px 0px;
    &.multiple-badges {
      padding-top: 0px;
      .badge {
        margin-top: 18px;
      }
    }
    dt {
      width: 200px;
      ${({ theme }) => theme.fonts.p3};
    }
    dd.path-wrapper {
      margin-top: 0;
    }
  }
`;

export const DateDiffText = styled.span`
  color: ${({ theme }) => theme.colors.tertiary};
  position: relative;
  padding-left: 20px;
  white-space: nowrap;
  &:after {
    content: "";
    width: 1px;
    height: 10px;
    background-color: ${({ theme }) => theme.colors.dimmed100};
    ${mixins.posTopCenterLeft(0)};
    margin: 0px 10px;
  }
`;

export const FitContentA = styled.a`
  width: 100%;
  max-width: fit-content;
`;

// Same box as FitContentA, but for use inside next/link's <Link> — which already
// renders its own <a> — so we don't end up with an invalid <a> nested in <a>.
export const FitContentSpan = styled.span`
  width: 100%;
  max-width: fit-content;
`;

export const LinkWrapper = styled.a`
  display: flex;
  flex-direction: row;
  gap: 4px;
  width: 100%;
  max-width: fit-content;
  height: 28px;
  align-self: flex-end;
  align-items: center;
  transition: 0.2s;
  color: ${({ theme }) => theme.colors.gray300};
  cursor: pointer;

  &:hover {
    opacity: 0.6;
  }

  .icon-link {
    display: flex;
    width: 18px;
    height: 18px;
    * {
      stroke: ${({ theme }) => theme.colors.gray300};
    }
  }
`;
