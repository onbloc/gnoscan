/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import { media, supports } from "@/common/values/ui.constant";
import { useRecoilValue } from "recoil";
import { themeState } from "@/states/theme";
import { DatatableData, DatatableHeader } from ".";
import IconTableLoading from "@/assets/svgs/icon-table-loading.svg";
import { zindex } from "@/common/values/z-index";

interface Props<T> {
  maxWidth?: number;
  headers: Array<DatatableHeader.Header<T>>;
  datas: Array<T> | null;
  supported?: boolean;
  loading?: boolean;
  sortOption?: { field: string; order: string };
  setSortOption?: (sortOption: { field: any; order: any }) => void;
  renderDetails?: (data: T) => React.ReactNode;
}

export const Datatable = <T extends { [key in string]: any }>({
  headers,
  datas,
  maxWidth,
  sortOption,
  loading,
  supported = true,
  setSortOption,
  renderDetails,
}: Props<T>) => {
  const datatableRef = useRef<HTMLDivElement>(null);
  const themeMode = useRecoilValue(themeState);
  const themedHeaders = headers.map(header => ({ ...header, themeMode }));

  useEffect(() => {
    onHandleHideTooltips();
    datatableRef.current?.addEventListener("scroll", onHandleHideTooltips);
    return () => {
      datatableRef.current?.removeEventListener("scroll", onHandleHideTooltips);
    };
  }, [datatableRef]);

  const onHandleHideTooltips = () => {
    window?.dispatchEvent(new Event("resize"));
  };

  // Column tracks of the grid the table turns into on mobile: as wide as the content, up to the width of the column,
  // or the fixed width of a column that sets one.
  const columns = headers.map(header => header.mobileWidth ?? `fit-content(${header.width ?? "100%"})`).join(" ");

  return (
    <Container maxWidth={maxWidth} ref={datatableRef}>
      <div className="scroll-wrapper" style={{ "--cols": columns } as React.CSSProperties}>
        <DatatableHeader.HeaderRow headers={themedHeaders} sortOption={sortOption} setSortOption={setSortOption} />
        {loading && (
          <div className="loading-wrapper">
            <IconTableLoading />
          </div>
        )}
        {!loading && datas && datas?.length > 0 && (
          <DatatableData.DataList headers={themedHeaders} datas={datas || []} renderDetails={renderDetails} />
        )}
        {!loading && !datas?.length && supported && (
          <div className="no-content-wrapper">
            <span>{"No data to display"}</span>
          </div>
        )}
        {!loading && !datas?.length && !supported && (
          <div className="no-content-wrapper">
            <span>{"Not Supported"}</span>
          </div>
        )}
      </div>
    </Container>
  );
};

const Container = styled.div<{ maxWidth?: number }>`
  &::-webkit-scrollbar {
    width: 0px;
    display: none;
  }

  * {
    -webkit-box-sizing: border-box;
    -moz-box-sizing: border-box;
    box-sizing: border-box;
  }

  & {
    position: relative;
    display: flex;
    flex-direction: column;
    width: 100%;
    height: auto;
    padding: var(--table-y) var(--table-x);
    background-color: ${({ theme }) => theme.colors.base};
    border-radius: 10px;
    overflow-x: auto;

    // The table sits on the card itself below desktop, so it needs no panel of its own.
    ${media.NOT_DESKTOP} {
      background-color: transparent;
      border-radius: 0;
    }

    .scroll-wrapper {
      display: flex;
      flex-direction: column;
      width: 100%;
      min-width: ${({ maxWidth }) => (maxWidth ? `${maxWidth}px` : "1146px")};
      z-index: ${zindex.scrollbar};
    }

    // Below desktop the columns fit their content instead of keeping their fixed widths, like a plain table.
    ${media.NOT_DESKTOP} {
      ${supports.SUBGRID} {
        .scroll-wrapper {
          display: grid;
          grid-template-columns: var(--cols);
          width: max-content;
          min-width: 100%;
          // A table narrower than its card spreads its columns over the card.
          justify-content: space-between;
        }

        .loading-wrapper,
        .no-content-wrapper {
          grid-column: 1 / -1;
        }
      }
    }

    @keyframes rotating {
      from {
        -webkit-transform: rotate(0deg);
      }
      to {
        -webkit-transform: rotate(360deg);
      }
    }

    .loading-wrapper {
      display: flex;
      width: 100%;
      min-height: 284px;
      justify-content: center;
      align-items: center;

      svg {
        animation: rotating 1s linear infinite;
      }

      stop {
        stop-color: ${({ theme }) => theme.colors.surface};
      }

      circle {
        fill: ${({ theme }) => theme.colors.surface};
      }
    }

    // The panel is transparent below desktop and sits on either a base or a surface card, so the spinner uses a mid tone that contrasts with both.
    ${media.NOT_DESKTOP} {
      .loading-wrapper {
        stop {
          stop-color: ${({ theme }) => theme.colors.tertiary};
        }

        circle {
          fill: ${({ theme }) => theme.colors.tertiary};
        }
      }
    }

    .no-content-wrapper {
      display: flex;
      width: 100%;
      min-height: 100px;
      justify-content: center;
      align-items: center;

      span {
        color: ${({ theme }) => theme.colors.tertiary};
        font-weight: 400;
      }
    }

    .time,
    .fee {
      padding: var(--cell-y) 0 var(--cell-y) 8px;
    }

    .functions {
      padding: var(--cell-y) 0 var(--cell-y) var(--cell-x);
    }
  }
`;
