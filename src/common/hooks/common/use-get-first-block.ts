import { keepPreviousData } from "@tanstack/react-query";
import { useGetBlockQuery } from "@/common/react-query/block";

export const useGetFirstBlock = () => {
  const { data: firstBlock, isFetched } = useGetBlockQuery(1, {
    placeholderData: keepPreviousData,
  });

  return {
    isFetched,
    firstBlock,
  };
};
