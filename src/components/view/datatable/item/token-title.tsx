import React, { useMemo } from "react";
import Link from "next/link";
import styled from "styled-components";

import { useTokenMeta } from "@/common/hooks/common/use-token-meta";
import { useNetwork } from "@/common/hooks/use-network";
import { media } from "@/common/values/ui.constant";
import Text from "@/components/ui/text";
import { titleLinkCss, tokenNameCss } from "@/styles/css/title-ellipsis";
import UnknownToken from "@/assets/svgs/icon-unknown-token.svg";

interface Props {
  token: string | undefined;
  imagePath: string | undefined;
  name: string | undefined;
  symbol: string;
  pkgPath: string;
}

export const TokenTitle = ({ name, symbol, pkgPath, imagePath }: Props) => {
  const { isFetchedGRC20Tokens, getTokenImage } = useTokenMeta();
  const { getUrlWithNetwork } = useNetwork();

  const imageUrl = useMemo(() => {
    if (!imagePath || !isFetchedGRC20Tokens) {
      return null;
    }
    return getTokenImage(imagePath);
  }, [imagePath, isFetchedGRC20Tokens, getTokenImage]);

  return (
    <TitleLink href={getUrlWithNetwork(`/tokens/${pkgPath}`)}>
      <TokenTitleWrapper>
        {imageUrl ? (
          <img className="token" src={imageUrl} alt="token logo" />
        ) : (
          <div className="unknown-token">
            <UnknownToken width="20" height="20" />
          </div>
        )}

        <Text className="token-name" type="p4" title={`${name} (${symbol})`}>
          <span className="name">{name}</span> <span className="symbol">({symbol})</span>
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
