/* eslint-disable @typescript-eslint/no-explicit-any */
import theme, { PaletteKeyType } from "@/styles/theme";
import styled, { css } from "styled-components";
import { media, supports } from "@/common/values/ui.constant";
import { Header } from "../header";

export interface Option<T> {
  themeMode?: string | any;
  colorName?: PaletteKeyType;
  width?: string;
  // Fixed width below desktop for a column whose content varies a lot, instead of fitting the widest row.
  mobileWidth?: string;
  headerAlign?: "left" | "center" | "right";
  align?: "left" | "center" | "right";
  flex?: boolean;
  sort?: boolean;
  itemClassName?: string;
  renderOption?: (value: any, data: T) => React.ReactNode;
}

export const headerOptionByHeader = <T extends { [key in string]: any }>(header: Header<T>): Option<T> => {
  return {
    themeMode: header.themeMode ?? "light",
    colorName: "primary",
    width: header.width ?? "100%",
    align: header.headerAlign ?? header.align ?? "left",
    flex: header.flex ?? true,
    sort: header.sort ?? false,
    renderOption: header.renderOption,
  };
};

export const dataOptionByHeader = <T extends { [key in string]: any }>(header: Header<T>): Option<T> => {
  return {
    themeMode: header.themeMode ?? "light",
    colorName: header.colorName ?? "primary",
    width: header.width ?? "100%",
    align: header.align ?? "left",
    flex: header.flex ?? true,
    sort: header.sort ?? false,
    renderOption: header.renderOption,
  };
};

export const ColumnOption = styled.div<{ options: Option<any> }>`
  & {
    display: flex;
    flex-direction: row;
    flex-grow: 1;
    flex-basis: auto;
    height: 100%;
    padding: var(--cell-y) var(--cell-x);
    align-items: center;
    min-width: ${({ options }) => options.width};
    ${({ options }) => optionColor(options.themeMode, options.colorName)};
    ${({ options }) => optionWidth(options.width)};
    ${({ options }) => optionFlex(options.flex)};
    ${({ options }) => optionAlign(options.align)};

    .ellipsis {
      text-overflow: ellipsis;
      overflow: hidden;
      white-space: nowrap;
    }

    ${media.NOT_DESKTOP} {
      ${supports.SUBGRID} {
        // The grid sizes the columns on mobile; the three ampersands beat the width rules of the cells that extend this.
        &&& {
          width: auto;
          min-width: 0;
          max-width: none;
        }
      }
    }
  }
`;

// The rows of the datatable join the column tracks of the table on mobile.
export const subgridRow = css`
  ${media.NOT_DESKTOP} {
    ${supports.SUBGRID} {
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: subgrid;
    }
  }
`;

const optionColor = (themeMode?: string, colorName?: PaletteKeyType) => {
  const themeType = themeMode !== "light" ? "darkTheme" : "lightTheme";
  const colorType = colorName ?? "primary";
  return `color: ${theme[themeType][colorType]};`;
};

const optionWidth = (width?: string) => {
  return `width: ${width ?? "100%"};`;
};

const optionFlex = (flex?: boolean) => {
  return `flex-shrink: ${flex ? 1 : 0};`;
};

const optionAlign = (align?: "left" | "center" | "right") => {
  let alignValue = "flex-start";
  switch (align) {
    case "left":
      alignValue = "flex-start";
      break;
    case "right":
      alignValue = "flex-end";
      break;
    case "center":
      alignValue = "center";
      break;
    default:
      break;
  }
  return `justify-content: ${alignValue};`;
};
