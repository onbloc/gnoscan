import React from "react";

import { useGetTokenById, useGetTokenTransfersById } from "@/common/react-query/token/api";
import { useTokenResourceMeta } from "@/common/hooks/common/use-token-resource-meta";
import { formatDisplayPackagePath, makeDisplayNumber } from "@/common/utils/string-util";
import PathText from "@/components/ui/path-text/PathText";
import { TokenSummary } from "@/types/data-type";

import { useNetwork } from "@/common/hooks/use-network";
import { formatTokenDecimal, isWugnotPackagePath } from "@/common/utils/token.utility";
import { getAddressDisplayText } from "@/common/utils/address-label.utility";
import { formatUsd, formatUsdWhole, getUsdValue } from "@/common/utils/price.utility";
import { PriceChangeText } from "@/components/ui/text/price-change-text";
import { GRC20_REGISTRY_PATH, WUGNOT_DISPLAY_NAME } from "@/common/values/constant-value";
import { useTokenPrice } from "@/common/hooks/common/use-token-price";
import Badge from "@/components/ui/badge";
import { AddressLink, DescriptionField, Field, FieldWithTooltip } from "@/components/ui/detail-field";
import { DLWrap } from "@/components/ui/detail-page-common-styles";
import ShowLog from "@/components/ui/show-log";
import Text from "@/components/ui/text";
import { CopyTooltip } from "@/components/ui/tooltip/copy-tooltip";
import DataSection from "@/components/view/details-data-section";
import TableSkeleton from "../../common/table-skeleton/TableSkeleton";
import * as S from "./TokenSummary.styles";
import PublicFunctions from "@/components/ui/public-functions";

interface TokenSummaryProps {
  tokenId: string;
}

const TOOLTIP_PACKAGE_PATH = (
  <>
    A unique identifier that serves as
    <br />a contract address on Gno.land.
  </>
);

const StandardNetworkTokenSummary = ({ tokenId }: TokenSummaryProps) => {
  const { getUrlWithNetwork } = useNetwork();

  const { data, isFetched } = useGetTokenById(tokenId);
  const { getPriceEntry } = useTokenPrice();
  const { getTokenMeta, getTokenDescription, isSuccess: isTokenResourceLoaded } = useTokenResourceMeta();
  // Same query as the first page of the Token Transfers tab, so the count comes from the shared cache.
  // Not kept across tokens or networks: this summary is not remounted, so it would show the previous count.
  const { data: transfersData } = useGetTokenTransfersById(
    { path: tokenId, page: 1 },
    { enabled: !!tokenId, placeholderData: undefined },
  );
  const transferCount = transfersData?.page.totalCount;
  const isRegistered = data?.data?.isRegYn === "Y";

  const tokenSummary: TokenSummary | null = React.useMemo(() => {
    const summaryData = data?.data;

    if (!summaryData) return null;

    const resolved = getTokenMeta(summaryData.tokenId || summaryData.path, {
      name: summaryData.name,
      symbol: summaryData.symbol,
      decimals: summaryData.decimals,
    });

    return {
      tokenId: summaryData.tokenId,
      slug: summaryData.slug,
      name: isWugnotPackagePath(summaryData.path) ? WUGNOT_DISPLAY_NAME : resolved.name,
      symbol: resolved.symbol,
      decimals: resolved.decimals,
      packagePath: summaryData.path,
      owner: summaryData.owner,
      ownerName: summaryData.ownerName,
      ownerLabel: summaryData.ownerLabel,
      ownerLabelType: summaryData.ownerLabelType,
      functions: summaryData.funcTypesList,
      // Kept as a string so large supplies keep full precision for display and market cap.
      totalSupply: formatTokenDecimal(summaryData.totalSupply, resolved.decimals),
      holders: summaryData.holders,
    };
  }, [data?.data, getTokenMeta]);

  const files = React.useMemo(() => {
    const sourceFiles = data?.data?.sourceFiles;

    if (!Array.isArray(sourceFiles)) {
      return [];
    }

    return (
      data?.data?.sourceFiles?.map(file => {
        return {
          name: file.filename ?? "",
          body: file.content ?? "",
        };
      }) ?? []
    );
  }, [data?.data]);

  if (!isFetched) return <TableSkeleton />;

  // The polled /prices entry wins over the price returned with the token.
  const priceEntry = tokenSummary ? getPriceEntry(tokenSummary.tokenId || tokenSummary.packagePath) : null;
  const priceValue = priceEntry ? priceEntry.price : data?.data?.price;
  const changeRate = priceEntry ? priceEntry.changeRateOneDay : data?.data?.changeRateOneDay;
  const price = formatUsd(priceValue);
  const marketCap = priceValue ? formatUsdWhole(getUsdValue(tokenSummary?.totalSupply ?? 0, priceValue)) : null;

  return (
    <DataSection title="Summary">
      <Field label="Name">
        <Badge>{tokenSummary?.name}</Badge>
      </Field>
      <Field label="Symbol">
        <Badge>{tokenSummary?.symbol}</Badge>
      </Field>
      <FieldWithTooltip label="Path" tooltipContent={TOOLTIP_PACKAGE_PATH}>
        <Badge>
          <Text type="p4" color="blue" className="username-text ellipsis">
            <S.StyledA href={getUrlWithNetwork(`/realms/details?path=${tokenSummary?.packagePath}`)}>
              <PathText path={tokenSummary?.packagePath} />
            </S.StyledA>
          </Text>
          <CopyTooltip variant="path" copyText={tokenSummary?.packagePath} />
        </Badge>
      </FieldWithTooltip>
      <Field label="Registered">
        {isRegistered ? (
          <Badge>
            <Text type="p4" color="blue" className="username-text">
              <S.StyledA href={getUrlWithNetwork(`/realms/details?path=${GRC20_REGISTRY_PATH}`)}>
                {formatDisplayPackagePath(GRC20_REGISTRY_PATH)}
              </S.StyledA>
            </Text>
            <CopyTooltip variant="path" copyText={GRC20_REGISTRY_PATH} />
          </Badge>
        ) : (
          <Badge>-</Badge>
        )}
      </Field>
      <Field label="Decimals">
        <Badge>{tokenSummary?.decimals}</Badge>
      </Field>
      <DLWrap>
        <dt>Public Functions</dt>
        <PublicFunctions>
          {(tokenSummary?.functions ?? []).map((functionName: string, index: number) => (
            <Badge type="blue" key={index}>
              <Text type="p4" color="white">
                {functionName}
              </Text>
            </Badge>
          ))}
        </PublicFunctions>
      </DLWrap>
      <Field label="Creator">
        {tokenSummary?.owner === "genesis" ? (
          <Badge>
            <Text type="p4" color="blue" className="ellipsis">
              {getAddressDisplayText({
                address: tokenSummary?.owner,
                name: tokenSummary?.ownerName,
                label: tokenSummary?.ownerLabel,
              }) || ""}
            </Text>
          </Badge>
        ) : (
          <AddressLink
            address={tokenSummary?.owner || ""}
            addressName={tokenSummary?.ownerName || ""}
            copyText={tokenSummary?.owner || ""}
            getUrlWithNetwork={getUrlWithNetwork}
            label={tokenSummary?.ownerLabel}
            labelType={tokenSummary?.ownerLabelType}
          />
        )}
      </Field>
      <Field
        label={
          <span>
            Market Cap <S.Divider>|</S.Divider> Price
          </span>
        }
      >
        <Badge>
          {price ? (
            <S.PriceText>
              <span>
                {marketCap ?? "-"} <S.Divider>|</S.Divider> {price}
              </span>
              <PriceChangeText change={changeRate} />
            </S.PriceText>
          ) : (
            "-"
          )}
        </Badge>
      </Field>
      <Field label="Total Supply">
        <Badge>{makeDisplayNumber(tokenSummary?.totalSupply || 0)}</Badge>
      </Field>
      <Field label="Holders">
        <Badge>{makeDisplayNumber(tokenSummary?.holders || 0)}</Badge>
      </Field>
      {/* Counts transactions that moved this token, the same total as the Token Transfers tab. */}
      <Field label="Transfers">
        <Badge>{transferCount === undefined ? "-" : makeDisplayNumber(transferCount)}</Badge>
      </Field>
      {/* Only once both the token and the resource list loaded, so a failed load never shows the add link. */}
      {tokenSummary && isTokenResourceLoaded && (
        <DescriptionField description={getTokenDescription(tokenSummary.tokenId || tokenSummary.packagePath)} />
      )}
      {files && files.length > 0 && <ShowLog isTabLog={true} files={files} />}
    </DataSection>
  );
};

export default StandardNetworkTokenSummary;
