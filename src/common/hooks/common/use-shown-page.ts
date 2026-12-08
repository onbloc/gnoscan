import { useState } from "react";

/**
 * Page of the rows on screen. A request without data must not replace the last page with rows:
 * TanStack Query can reuse those rows as placeholder data after an intervening failure.
 */
export const useShownPage = (
  page: number,
  { data, isPlaceholderData }: { data: unknown; isPlaceholderData: boolean },
) => {
  const [shown, setShown] = useState(page);
  if (data !== undefined && !isPlaceholderData && shown !== page) setShown(page);

  return isPlaceholderData ? shown : page;
};
