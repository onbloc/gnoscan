import { useState } from "react";

/**
 * Use the displayed page, not the requested `page`, to compute ranks and message numbers.
 * A request without data must not replace the last page with rows, because TanStack Query
 * can reuse those rows as placeholder data after an intervening failure.
 */
export const useShownPage = (
  page: number,
  { data, isPlaceholderData }: { data: unknown; isPlaceholderData: boolean },
) => {
  const [shown, setShown] = useState(page);
  if (data !== undefined && !isPlaceholderData && shown !== page) setShown(page);

  return isPlaceholderData ? shown : page;
};
