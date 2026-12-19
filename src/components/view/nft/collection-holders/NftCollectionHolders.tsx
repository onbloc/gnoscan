import React from "react";

import { usePagedList } from "@/common/hooks/common/use-paged-list";
import { useGetRealmHoldersByPath } from "@/common/react-query/realm/api";
import { getAddressNameTag } from "@/common/utils/address-label.utility";
import { makeDisplayNumber } from "@/common/utils/string-util";
import type { RealmHolderModel } from "@/repositories/api/realm/response";

import Datatable, { DatatableOption } from "@/components/ui/datatable";
import { EllipsisText } from "@/components/ui/text/ellipsis-text";
import { DatatableItem } from "../../datatable";
import { FlushTableContainer } from "../../datatable/datatable.styles";
import { ListPagination } from "../../common/list-pagination/ListPagination";
import TableSkeleton from "../../common/table-skeleton/TableSkeleton";

type NftHolderRow = Omit<RealmHolderModel, "nameTag"> & {
  rank: number;
  nameTag: string | null;
};

const HEADERS = [
  DatatableOption.Builder.builder<NftHolderRow>()
    .key("rank")
    .name("#")
    .width(80)
    .renderOption(rank => <EllipsisText>{String(rank)}</EllipsisText>)
    .build(),
  DatatableOption.Builder.builder<NftHolderRow>()
    .key("address")
    .name("Address")
    .width(275)
    .colorName("blue")
    .renderOption((_, row) => (
      <DatatableItem.AddressCopy address={row.address} label={row.label} labelType={row.labelType} />
    ))
    .build(),
  DatatableOption.Builder.builder<NftHolderRow>()
    .key("nameTag")
    .name("Name Tag")
    .width(260)
    .renderOption(nameTag => <EllipsisText>{nameTag || "-"}</EllipsisText>)
    .build(),
  DatatableOption.Builder.builder<NftHolderRow>()
    .key("tokenCount")
    .name("Owned")
    .width(288)
    .renderOption(tokenCount => <EllipsisText>{makeDisplayNumber(tokenCount)}</EllipsisText>)
    .build(),
  DatatableOption.Builder.builder<NftHolderRow>()
    .key("percentage")
    .name("Percentage")
    .width(243)
    .renderOption(percentage => <EllipsisText>{`${percentage.toFixed(4)}%`}</EllipsisText>)
    .build(),
];

interface NftCollectionHoldersProps {
  tokenKey: string;
}

const NftCollectionHolders = ({ tokenKey }: NftCollectionHoldersProps) => {
  const list = usePagedList("nft-holders", tokenKey, useGetRealmHoldersByPath, { path: tokenKey });

  const holders = React.useMemo(
    () =>
      list.items.map((item, index): NftHolderRow => ({
        ...item,
        rank: list.startIndex + index + 1,
        nameTag: getAddressNameTag(item),
      })),
    [list.items, list.startIndex],
  );

  if (!list.isFetched) return <TableSkeleton />;

  return (
    <FlushTableContainer>
      <Datatable headers={HEADERS} datas={holders} />
      <ListPagination {...list.pagination} />
    </FlushTableContainer>
  );
};

export default NftCollectionHolders;
