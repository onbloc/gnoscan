import mixins from "@/styles/mixins";
import theme from "@/styles/theme";
import React, { useEffect, useRef } from "react";
import styled from "styled-components";
import Search from "@/assets/svgs/icon-search.svg";
import { media } from "@/common/values/ui.constant";
import SearchResult from "../search-result";
import { useRouter } from "@/common/hooks/common/use-router";
import { useNetwork } from "@/common/hooks/use-network";
import { useNetworkProvider } from "@/common/hooks/provider/use-network-provider";
import { useServiceProvider } from "@/common/hooks/provider/use-service-provider";
import StandardNetworkSearchResult from "../search-result/StandardNetworkSearchResult";
import { getSearchSubmitUrl } from "./search-submit-url";

interface SubInputProps {
  className?: string;
  value: string;
  placeholder?: string;
  setValue: (keyword: string) => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  clearValue?: () => void;
}

export const MainInput = ({
  className = "",
  value,
  placeholder = "Search by Tx / Account / Realm / Token",
  setValue,
  onChange,
  clearValue,
}: SubInputProps) => {
  const { isCustomNetwork } = useNetworkProvider();
  const { apiSearchRepository } = useServiceProvider();
  const { getUrlWithNetwork } = useNetwork();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    clearValue && clearValue();
  }, [router.asPath]);

  const moveSearchPage = async () => {
    const searchUrl = await getSearchSubmitUrl(value, getUrlWithNetwork, isCustomNetwork, apiSearchRepository);
    if (!searchUrl) return;

    router.push(searchUrl);
  };

  const onKeyDownInput = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // The dropdown already handled Enter by opening the selected result.
    if (event.key === "Enter" && !event.nativeEvent.defaultPrevented) {
      moveSearchPage();
      setValue("");
    }
  };

  const onClickSearchButton = () => {
    moveSearchPage();
  };

  return (
    <Wrapper className={className}>
      <Input
        ref={inputRef}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDownInput}
        type="text"
        placeholder={placeholder}
        aria-label="Search"
      />
      <Button onClick={onClickSearchButton} aria-label="Search">
        <Search className="search-icon" />
      </Button>
      {isCustomNetwork ? <SearchResult inputRef={inputRef} /> : <StandardNetworkSearchResult inputRef={inputRef} />}
    </Wrapper>
  );
};

const Wrapper = styled.div`
  ${mixins.flexbox("row", "center", "space-between")};
  position: relative;
  background-color: ${theme.darkTheme.dimmed200};
  padding: 10px;
  border-radius: 17px;
  height: 68px;
  width: 100%;
  ${({ theme }) => theme.fonts.p4};
  .search-icon {
    stroke: ${({ theme }) => theme.colors.white};
  }
  ${media.DESKTOP} {
    ${({ theme }) => theme.fonts.p2};
  }
`;

const Button = styled.button`
  ${mixins.flexbox("row", "center", "center")};
  background-color: #2d262c;
  width: 48px;
  height: 100%;
  border-top-right-radius: 8px;
  border-bottom-right-radius: 8px;
  cursor: pointer;
`;

const Input = styled.input`
  ${({ theme }) => theme.fonts.p4};
  border-top-left-radius: 7px;
  border-bottom-left-radius: 7px;
  border-top-right-radius: 0px;
  border-bottom-right-radius: 0px;
  background: #ffffff;
  flex-grow: 1;
  height: 100%;
  padding: 0px 24px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: #000000;
  &::placeholder {
    color: #c2c2c2;
  }
`;
