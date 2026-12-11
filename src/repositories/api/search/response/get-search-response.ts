import { ADDRESS_LABEL_TYPE } from "@/common/values/address-label.constant";
import { SEARCH_RESULT_TYPE } from "@/common/values/search.constant";

export interface SearchResult {
  title: string;
  description: string;
  link: string;
  type: SEARCH_RESULT_TYPE;
  // Known address label of an ACCOUNT result; omitted when the address has none.
  label?: string | null;
  labelType?: ADDRESS_LABEL_TYPE | null;
}

export type GetSearchResponse = SearchResult[];
