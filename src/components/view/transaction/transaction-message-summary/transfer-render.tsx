import React, { CSSProperties } from "react";
import Link from "next/link";
import styled, { css } from "styled-components";
import { useQueries } from "@tanstack/react-query";
import BigNumber from "bignumber.js";

import Text from "@/components/ui/text";
import { CopyTooltip } from "@/components/ui/tooltip/copy-tooltip";
import { PhishingWarningTooltip } from "@/components/ui/tooltip/phishing-warning-tooltip/PhishingWarningTooltip";
import GNOTIcon from "@/assets/svgs/icon-gnoscan-symbol-light.svg";
import UnknownToken from "@/assets/svgs/icon-unknown-token.svg";
import { AmountText } from "@/components/ui/text/amount-text";
import { UsdValueText } from "@/components/ui/text/usd-value-text";
import { GNOTToken, useTokenMeta } from "@/common/hooks/common/use-token-meta";
import { useTokenResourceMeta } from "@/common/hooks/common/use-token-resource-meta";
import { useNetwork } from "@/common/hooks/use-network";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import { useNetworkProvider } from "@/common/hooks/provider/use-network-provider";
import { textEllipsis } from "@/common/utils/string-util";
import { getAddressLinkPath } from "@/common/utils/address-label.utility";
import { ADDRESS_LABEL_TYPE } from "@/common/values/address-label.constant";
import { CACHE_POLICY } from "@/common/values/query.constant";
import {
  findByTokenKey,
  getFallbackTokenSymbol,
  getTokenKeySymbol,
  makeTokenPath,
  stripTokenKeySymbol,
  toBarePackagePath,
  stripGnoLandPrefix,
} from "@/common/utils/token.utility";
import { ActionAsset, AssetTransfer, TransactionSummaryDetail } from "@/types/data-type";

export interface TokenDisplayInfo {
  decimals?: number;
  symbol?: string;
  tokenKey?: string;
}

export const useTokenInfosByKeys = (tokenKeys: string[]): Record<string, TokenDisplayInfo> => {
  const { apiTokenRepository } = useServiceProvider();
  const { currentNetwork } = useNetworkProvider();
  const { hasTokenResourceMeta, getTokenMeta } = useTokenResourceMeta();

  const queryKeys = React.useMemo(() => getTokenInfoQueryKeys(tokenKeys), [tokenKeys]);

  const tokenQueries = useQueries({
    queries: queryKeys.map(tokenKey => {
      const hasResourceMeta = hasTokenResourceMeta(tokenKey);
      return {
        queryKey: [currentNetwork?.chainId || "", "transferSummaryTokenDecimals", tokenKey],
        queryFn: () => {
          if (!apiTokenRepository) return Promise.reject(new Error("FAILED_INITIALIZE_REPOSITORY"));
          return apiTokenRepository.getTokenMetaByPath(tokenKey);
        },
        // The static resource list is the first-choice source; only hit the token-meta API
        // for tokens it doesn't cover.
        enabled: !!apiTokenRepository && !hasResourceMeta,
        retry: 1,
        ...CACHE_POLICY.COLD,
      };
    }),
  });

  return React.useMemo(() => {
    const map: Record<string, TokenDisplayInfo> = {};
    queryKeys.forEach((tokenKey, index) => {
      const packagePath = toBarePackagePath(tokenKey);
      const hasResourceMeta = hasTokenResourceMeta(tokenKey);
      const token = tokenQueries[index]?.data?.data;
      if (!hasResourceMeta && !token) return;

      const resolved = getTokenMeta(tokenKey, {
        name: token?.name ?? "",
        symbol: token?.symbol ?? "",
        decimals: token?.decimals ?? 0,
      });

      map[tokenKey] = {
        decimals: resolved.decimals,
        symbol: resolved.symbol,
        tokenKey: toTokenKey(token?.path || packagePath, resolved.symbol),
      };
    });

    return withTokenKeyAliases(map, tokenKeys);
  }, [tokenKeys, queryKeys, tokenQueries, hasTokenResourceMeta, getTokenMeta]);
};

interface Grc20AmountLeg {
  assetType: string;
  amount: { denom: string };
}

export const SUMMARY_ASSET_TYPES = {
  NATIVE: "native",
  GRC20: "grc20",
} as const;

export const useGrc20TokenInfos = (items: Grc20AmountLeg[]): Record<string, TokenDisplayInfo> => {
  const grc20TokenKeys = React.useMemo(() => {
    const keys = new Set<string>();
    items.forEach(item => {
      if (item.assetType === SUMMARY_ASSET_TYPES.GRC20) keys.add(item.amount.denom);
    });
    return Array.from(keys);
  }, [items]);

  return useTokenInfosByKeys(grc20TokenKeys);
};

const isGrc20AssetType = (assetType: string) => assetType.includes("/");

/**
 * Line height for the summary line's 18px/500 text, set to 28px per Figma.
 *
 * @remarks
 * The value is not one of the app's shared text tokens (the closest, p2, uses 26px), so it
 * is applied as an inline override instead of being added to the theme for a single call site.
 */
export const SUMMARY_LINE_HEIGHT: CSSProperties = { lineHeight: "28px" };
// Every word of the 18px summary sentence is Roboto Medium per Figma.
export const SUMMARY_FONT_WEIGHT = 500;
const COMPACT_TRANSFER_LINE_HEIGHT: CSSProperties = { lineHeight: "20px" };

/**
 * Flex layout for a single summary sentence.
 *
 * @remarks
 * Below desktop a long sentence wraps, so the row gap is dropped to keep its wrapped rows
 * reading as one sentence. The parent's gap still separates sentences.
 */
export const summaryLineCss = css`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;

  @media (max-width: 1279px) {
    row-gap: 0;
  }
`;

// Figma separates the words of the 18px sentence with a single space (4.47px in 18px Roboto).
export const SummaryLine = styled.div`
  ${summaryLineCss}
  column-gap: 4.47px;
`;

// Token-denominated asset keys of order actions, besides the "amount*" ones.
const ORDER_AMOUNT_KEYS: Record<string, true> = {
  makingAmount: true,
  takingAmount: true,
  userOutput: true,
  refundIn: true,
  refundAmount: true,
  depositAmount: true,
  referenceAmountOut: true,
  executedAmountIn: true,
  executedAmountOut: true,
  refundedAmount: true,
  claimedAmount: true,
  forwardedAmount: true,
  pendingAmount: true,
};

export const useActionTokenInfos = (actions: { assets: ActionAsset[] }[]) => {
  const tokenKeys = React.useMemo(() => {
    const keys = new Set<string>();
    actions.forEach(action => {
      action.assets.forEach(asset => {
        // Compared to true so inherited keys don't count.
        const isAmount = asset.key.startsWith("amount") || ORDER_AMOUNT_KEYS[asset.key] === true;
        if (isAmount && isGrc20AssetType(asset.assetType)) keys.add(asset.assetType);
        // createPool's "pool" ("token0Path:token1Path:fee") and a DCA "groupId"
        // ("inputToken:outputToken:interval:slotOffset") start with a token pair that has no
        // amount leg to key off, so pull it out here too.
        if (asset.key === "pool" || asset.key === "groupId") {
          asset.value
            .split(":")
            .slice(0, 2)
            .forEach(tokenPath => {
              if (isGrc20AssetType(tokenPath)) keys.add(tokenPath);
            });
        }
      });
    });
    return Array.from(keys);
  }, [actions]);

  return useTokenInfosByKeys(tokenKeys);
};

export const getTransferSummaryLines = (
  numOfMessage: number,
  summary: TransactionSummaryDetail | null | undefined,
  hasRenderableActions: boolean,
): AssetTransfer[] => {
  if (!summary || hasRenderableActions || summary.transfers.length === 0) return [];
  if (summary.transfers.length !== numOfMessage) return [];
  if (
    !summary.transfers.every(
      transfer => transfer.assetType === SUMMARY_ASSET_TYPES.NATIVE || transfer.assetType === SUMMARY_ASSET_TYPES.GRC20,
    )
  )
    return [];

  return summary.transfers;
};

/**
 * Resolves a token symbol the same way TokenAmountDisplay does: the registry entry, or else
 * the last "." segment of the token path.
 *
 * @remarks
 * Exported for callers that need only the symbol, not a full amount.
 */
export function getTokenSymbol(tokenKey: string, tokenInfosByTokenKey: Record<string, TokenDisplayInfo>): string {
  const tokenInfo = findByTokenKey(tokenInfosByTokenKey, tokenKey);
  return tokenInfo?.symbol || getFallbackTokenSymbol(tokenKey);
}

export const TransferAddress = ({
  address,
  label,
  labelType,
  compact = false,
}: {
  address: string;
  label?: string | null;
  labelType?: ADDRESS_LABEL_TYPE | null;
  compact?: boolean;
}) => {
  const { getUrlWithNetwork } = useNetwork();
  const textType = compact ? "p4" : "p2";
  const textStyle = compact ? COMPACT_TRANSFER_LINE_HEIGHT : SUMMARY_LINE_HEIGHT;
  const isRealm = labelType === ADDRESS_LABEL_TYPE.REALM && !!label;

  if (!address && !label) {
    return (
      <Text type={textType} color="primary" fontWeight={compact ? 400 : SUMMARY_FONT_WEIGHT} style={textStyle}>
        -
      </Text>
    );
  }

  return (
    <AddressChip>
      {isRealm ? (
        <RealmLink pkgPath={label as string} compact={compact}>
          {stripGnoLandPrefix(label as string)}
        </RealmLink>
      ) : (
        <Link href={getUrlWithNetwork(getAddressLinkPath({ address, label, labelType }))}>
          <Text
            type={textType}
            color="blue"
            fontWeight={compact ? 400 : SUMMARY_FONT_WEIGHT}
            display="contents"
            style={textStyle}
          >
            {label || textEllipsis(address, 6)}
          </Text>
        </Link>
      )}
      {/* The chip gap is 6px; the design puts 5px around the 20x18 icon */}
      <PhishingWarningTooltip labelType={labelType} marginLeft={-1} marginRight={-1} />
      <CopyTooltip variant="plain" iconClassName="copy-icon" copyText={address || label || ""} />
    </AddressChip>
  );
};

export const RealmLink = ({
  pkgPath,
  children,
  compact = false,
}: {
  pkgPath: string;
  children: React.ReactNode;
  compact?: boolean;
}) => {
  const { getUrlWithNetwork } = useNetwork();

  return (
    <Link href={getUrlWithNetwork(`/realms/details?path=${pkgPath}`)}>
      <Text
        type={compact ? "p4" : "p2"}
        color="blue"
        fontWeight={compact ? 400 : SUMMARY_FONT_WEIGHT}
        display="contents"
        style={compact ? COMPACT_TRANSFER_LINE_HEIGHT : SUMMARY_LINE_HEIGHT}
      >
        {children}
      </Text>
    </Link>
  );
};

// USD value after the token chip. Use the existing summary price color in both
// the compact transfer lists and top summary sentences.
// The parent line's flex gap provides the spacing.
const SummaryUsdValue = ({
  tokenKey,
  amount,
  compact = false,
}: {
  tokenKey: string;
  amount: string;
  compact?: boolean;
}) => (
  <UsdValueText
    tokenKey={tokenKey}
    amount={amount}
    type={compact ? "p4" : "p2"}
    color="tertiary"
    fontWeight={compact ? 400 : SUMMARY_FONT_WEIGHT}
    margin="0"
    style={compact ? COMPACT_TRANSFER_LINE_HEIGHT : SUMMARY_LINE_HEIGHT}
  />
);

export const findAsset = (assets: ActionAsset[], key: string) => assets.find(asset => asset.key === key);
// Blue only when it's an actual link (href) - an unlinked reference is just a specific value,
// same as any other Plain, not something a user could click through.
export const Ref = ({
  label,
  value,
  href,
  internal = false,
}: {
  label?: string;
  value: string;
  href?: string;
  // In-app route: opens in the same tab.
  internal?: boolean;
}) => {
  const text = (
    <Text
      type="p2"
      color={href ? "blue" : "primary"}
      fontWeight={SUMMARY_FONT_WEIGHT}
      display="contents"
      style={SUMMARY_LINE_HEIGHT}
    >
      {label ? `${label} #${value}` : `#${value}`}
    </Text>
  );

  if (!href) return text;
  if (internal) return <Link href={href}>{text}</Link>;

  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {text}
    </a>
  );
};

export const Verb = ({ children }: { children: React.ReactNode }) => (
  <Text type="p2" color="tertiary" fontWeight={SUMMARY_FONT_WEIGHT} style={SUMMARY_LINE_HEIGHT}>
    {children}
  </Text>
);

export function joinAmounts(
  assets: ActionAsset[],
  renderAmount: (asset: ActionAsset) => React.ReactNode,
  separator: React.ReactNode = "+",
): React.ReactNode[] {
  return assets.map((asset, index) => (
    <React.Fragment key={`${asset.assetType}-${asset.key}-${asset.value}-${index}`}>
      {index > 0 && separator !== null && <Verb>{separator}</Verb>}
      {renderAmount(asset)}
    </React.Fragment>
  ));
}

// Linked "SYMBOL + icon" chip for a GRC20 token, with or without an amount next to it.
export const TokenLink = ({
  tokenKey,
  tokenInfosByTokenKey,
  compact = false,
}: {
  tokenKey: string;
  tokenInfosByTokenKey: Record<string, TokenDisplayInfo>;
  compact?: boolean;
}) => {
  const { getTokenImage } = useTokenMeta();
  const { getUrlWithNetwork } = useNetwork();
  const normalizedTokenKey = stripTokenKeySymbol(tokenKey);
  const tokenInfo = findByTokenKey(tokenInfosByTokenKey, tokenKey);
  const symbol = tokenInfo?.symbol || getFallbackTokenSymbol(tokenKey);
  const linkTokenKey = tokenInfo?.tokenKey || (symbol ? toTokenKey(normalizedTokenKey, symbol) : tokenKey);
  const imagePath = getTokenImage(linkTokenKey);

  return (
    <Link href={getUrlWithNetwork(makeTokenPath(linkTokenKey))}>
      <TokenChip>
        <Text
          type={compact ? "p4" : "p2"}
          color="blue"
          display="contents"
          fontWeight={500}
          style={compact ? COMPACT_TRANSFER_LINE_HEIGHT : SUMMARY_LINE_HEIGHT}
        >
          {symbol}
        </Text>
        {imagePath ? (
          <img className="token-icon" src={imagePath} alt="" />
        ) : (
          <UnknownToken className="token-icon" width="16" height="16" />
        )}
      </TokenChip>
    </Link>
  );
};

interface TokenAmountDisplayProps {
  tokenKey: string;
  rawValue: string;
  isGrc20: boolean;
  tokenInfosByTokenKey: Record<string, TokenDisplayInfo>;
  compact?: boolean;
}

const TokenAmountDisplay = ({
  tokenKey,
  rawValue,
  isGrc20,
  tokenInfosByTokenKey,
  compact = false,
}: TokenAmountDisplayProps) => {
  const { getTokenAmount, getTokenImage } = useTokenMeta();
  const textType = compact ? "p4" : "p2";
  const lineHeight = compact ? COMPACT_TRANSFER_LINE_HEIGHT.lineHeight : SUMMARY_LINE_HEIGHT.lineHeight;

  if (!isGrc20) {
    // Native assets aren't linkable to a `/tokens/[...path]` page like GRC20 is, so the
    // symbol stays plain text here, but it still gets the same icon chip treatment.
    const displayAmount = getTokenAmount(tokenKey, rawValue);
    const imagePath = getTokenImage(tokenKey);

    return (
      <>
        <AmountText
          value={displayAmount.value}
          denom=""
          maxSize={textType}
          minSize="p4"
          fontWeight={500}
          lineHeight={lineHeight}
        />
        <TokenChip>
          <Text
            type={textType}
            color="primary"
            display="contents"
            fontWeight={500}
            style={compact ? COMPACT_TRANSFER_LINE_HEIGHT : SUMMARY_LINE_HEIGHT}
          >
            {displayAmount.denom}
          </Text>
          {imagePath ? (
            <img className="token-icon" src={imagePath} alt="" />
          ) : displayAmount.denom === GNOTToken.symbol ? (
            <GNOTIcon className="token-icon gnot-token-icon" />
          ) : (
            <UnknownToken className="token-icon" width="16" height="16" />
          )}
        </TokenChip>
        <SummaryUsdValue tokenKey={tokenKey} amount={displayAmount.value} compact={compact} />
      </>
    );
  }

  const tokenInfo = findByTokenKey(tokenInfosByTokenKey, tokenKey);

  const decimals = tokenInfo?.decimals;
  const displayValue =
    decimals !== undefined
      ? BigNumber(rawValue).shiftedBy(-decimals).toString()
      : getTokenAmount(tokenKey, rawValue).value;

  return (
    <>
      <AmountText
        value={displayValue}
        denom=""
        maxSize={textType}
        minSize="p4"
        fontWeight={500}
        lineHeight={lineHeight}
      />
      <TokenLink tokenKey={tokenKey} tokenInfosByTokenKey={tokenInfosByTokenKey} compact={compact} />
      <SummaryUsdValue tokenKey={tokenKey} amount={displayValue} compact={compact} />
    </>
  );
};

interface TransferAmountProps {
  transfer: { assetType: string; amount: { value: string; denom: string } };
  tokenInfosByTokenKey: Record<string, TokenDisplayInfo>;
  compact?: boolean;
}

export const TransferAmount = ({ transfer, tokenInfosByTokenKey, compact = false }: TransferAmountProps) => (
  <TokenAmountDisplay
    tokenKey={transfer.amount.denom}
    rawValue={transfer.amount.value}
    isGrc20={transfer.assetType === SUMMARY_ASSET_TYPES.GRC20}
    tokenInfosByTokenKey={tokenInfosByTokenKey}
    compact={compact}
  />
);

interface ActionAmountProps {
  asset: ActionAsset;
  tokenInfosByTokenKey: Record<string, TokenDisplayInfo>;
}

export const ActionAmount = ({ asset, tokenInfosByTokenKey }: ActionAmountProps) => (
  <TokenAmountDisplay
    tokenKey={asset.assetType}
    rawValue={asset.value}
    isGrc20={isGrc20AssetType(asset.assetType)}
    tokenInfosByTokenKey={tokenInfosByTokenKey}
  />
);

function getTokenInfoQueryKeys(tokenKeys: string[]): string[] {
  const keys = new Set<string>();
  tokenKeys.forEach(tokenKey => {
    keys.add(tokenKey);
    keys.add(stripTokenKeySymbol(tokenKey));
  });
  return Array.from(keys);
}

function withTokenKeyAliases(
  tokenInfosByTokenKey: Record<string, TokenDisplayInfo>,
  tokenKeys: string[],
): Record<string, TokenDisplayInfo> {
  const map = { ...tokenInfosByTokenKey };

  tokenKeys.forEach(tokenKey => {
    const normalizedTokenKey = stripTokenKeySymbol(tokenKey);
    const sourceInfo = map[tokenKey];
    const currentInfo = map[normalizedTokenKey];
    const symbol = getTokenKeySymbol(tokenKey);
    if (!sourceInfo && !symbol) return;

    map[normalizedTokenKey] = {
      ...sourceInfo,
      ...currentInfo,
      symbol: currentInfo?.symbol || sourceInfo?.symbol || symbol,
      tokenKey: currentInfo?.tokenKey || sourceInfo?.tokenKey || toTokenKey(normalizedTokenKey, symbol),
    };
  });

  return map;
}

function toTokenKey(path: string, symbol?: string): string {
  if (!symbol) return path;
  const normalizedPath = stripTokenKeySymbol(path);
  return `${normalizedPath}.${symbol}`;
}

export const AddressChip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;

  .copy-icon {
    width: 16px;
    height: 16px;
    stroke: ${({ theme }) => theme.colors.primary};
    cursor: pointer;
    vertical-align: middle;
  }
`;

const TokenChip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;

  .token-icon {
    width: 18px;
    height: 18px;
    border-radius: 50%;
  }
`;
