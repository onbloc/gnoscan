"use client";
import React from "react";

import { useNetworkProvider } from "@/common/hooks/provider/use-network-provider";
import { makeDisplayNumber } from "@/common/utils/string-util";
import { NftCollectionListSortOption } from "@/common/types/token";
import { NftCollectionModel } from "@/repositories/api/token/response";
import { isNftStandardPackage } from "@/common/utils/token.utility";
import { TOOLTIP_PACKAGE_PATH } from "@/common/values/tooltip-content.constant";

import { CardTableContainer } from "@/components/view/datatable/datatable.styles";
import Datatable, { DatatableOption } from "@/components/ui/datatable";
import { EllipsisText } from "@/components/ui/text/ellipsis-text";
import { DatatableItem } from "../../datatable";
import TableSkeleton from "../../common/table-skeleton/TableSkeleton";

interface NftCollectionListTableProps {
  data: NftCollectionModel[];
  isFetched: boolean;
  isLoading: boolean;
  footer?: React.ReactNode;
  sortOption: NftCollectionListSortOption;
  setSortOption: (sortOption: NftCollectionListSortOption) => void;
}

export const StandardNetworkNftCollectionListTable = ({
  data,
  isFetched,
  footer,
  sortOption,
  setSortOption,
}: NftCollectionListTableProps) => {
  const { indexerQueryClient } = useNetworkProvider();

  const headers = [
    DatatableOption.Builder.builder<NftCollectionModel>()
      .key("name")
      .name("Collection Name")
      .width(229)
      .mobileWidth(150)
      .renderOption((_, data) => (
        <DatatableItem.NftCollectionTitle tokenId={data.tokenId} name={data.name} packagePath={data.path} />
      ))
      .build(),
    DatatableOption.Builder.builder().key("symbol").name("Symbol").width(159).build(),
    DatatableOption.Builder.builder().key("holders").name("Holders").sort().width(102).build(),
    DatatableOption.Builder.builder().key("transfers").name("Transfers").sort().width(106).build(),
    DatatableOption.Builder.builder<NftCollectionModel>()
      .key("totalSupply")
      .name("Total Supply")
      .sort()
      .width(134)
      .renderOption((_, data) => <EllipsisText>{makeDisplayNumber(data.totalSupply)}</EllipsisText>)
      .build(),
    DatatableOption.Builder.builder<NftCollectionModel>()
      .key("path")
      .name("Path")
      .width(242)
      .colorName("blue")
      .tooltip(TOOLTIP_PACKAGE_PATH)
      .renderOption(path => <DatatableItem.RealmPackage packagePath={path} maxWidth={210} />)
      .build(),
    DatatableOption.Builder.builder<NftCollectionModel>()
      .key("createdPackagePath")
      .name("NFT Standard")
      .width(174)
      .colorName("blue")
      .renderOption(path =>
        isNftStandardPackage(path) ? <DatatableItem.RealmPackage packagePath={path} maxWidth={147} /> : <>-</>,
      )
      .build(),
  ];

  if (!isFetched) return <TableSkeleton />;

  return (
    <CardTableContainer>
      <Datatable
        headers={headers}
        datas={data}
        sortOption={sortOption}
        setSortOption={setSortOption}
        supported={!!indexerQueryClient}
      />
      {footer}
    </CardTableContainer>
  );
};
