import Link from "next/link";
import styled from "styled-components";

import UnknownToken from "@/assets/svgs/icon-unknown-token.svg";
import { useNetwork } from "@/common/hooks/use-network";
import { makeTokenPath } from "@/common/utils/token.utility";
import { media } from "@/common/values/ui.constant";
import Text from "@/components/ui/text";
import { titleLinkCss, tokenNameCss } from "@/styles/css/title-ellipsis";
import { useMemo } from "react";

interface Props {
  token: string | undefined;
  imagePath: string | undefined;
  name: string | undefined;
  symbol: string;
  pkgPath: string;
}

export const StandardNetworkTokenTitle = ({ name, symbol, pkgPath, imagePath }: Props) => {
  const { getUrlWithNetwork } = useNetwork();
  const tokenKey = pkgPath && symbol ? `${pkgPath}.${symbol}` : pkgPath;

  const displaySymbol = useMemo(() => (symbol.length > 9 ? `${symbol.slice(0, 9)}...` : symbol), [symbol]);

  return (
    <TitleLink href={getUrlWithNetwork(makeTokenPath(tokenKey))}>
      <TokenTitleWrapper>
        {imagePath ? (
          <img className="token" src={imagePath} alt="token logo" />
        ) : (
          <div className="unknown-token">
            <UnknownToken width="20" height="20" />
          </div>
        )}

        <Text className="token-name" type="p4" title={`${name} (${symbol})`}>
          <span className="name">{name}</span> <span className="symbol">({displaySymbol})</span>
        </Text>
      </TokenTitleWrapper>
    </TitleLink>
  );
};

const TitleLink = styled(Link)`
  ${titleLinkCss};
`;

const TokenTitleWrapper = styled.div`
  & {
    display: flex;
    width: fit-content;
    height: auto;
    justify-content: center;
    align-items: center;
    color: ${({ theme }) => theme.colors.blue};
    cursor: pointer;

    .token,
    .unknown-token {
      width: 20px;
      height: 20px;
      margin-right: 10px;
      flex-shrink: 0;
    }

    .token-name {
      ${tokenNameCss};
    }

    ${media.NOT_DESKTOP} {
      max-width: 100%;
    }
  }
`;
