import { useCallback, useEffect, useReducer } from "react";
import { useRouter } from "next/router";

import { findTabByHash, writeTabHash } from "./tab-hash";

/**
 * Keeps a tab in sync with the URL hash: the hash tab opens on mount and after any hash or route change
 * (native hashchange, Next.js hash navigation, Back/Forward), and the returned `selectTab` selects a tab
 * and writes its hash. `tabs` must be a stable list of tab names.
 *
 * A change only re-renders; the hash is applied after that render so `setTab` is bound to the current
 * history entry. When the hash names no tab (e.g. Back to an entry without one), the re-render lets
 * history-entry state restore that entry's saved tab.
 */
export function useHashTab<T extends string>(tabs: readonly T[], setTab: (tab: T) => void) {
  const { events } = useRouter();
  const [syncCount, sync] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    window.addEventListener("hashchange", sync);
    events.on("routeChangeComplete", sync);
    events.on("hashChangeComplete", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      events.off("routeChangeComplete", sync);
      events.off("hashChangeComplete", sync);
    };
  }, [events]);

  useEffect(() => {
    const hashTab = findTabByHash(window.location.hash, tabs);
    if (hashTab) setTab(hashTab as T);
  }, [tabs, setTab, syncCount]);

  return useCallback(
    (tab: T) => {
      setTab(tab);
      writeTabHash(tab);
    },
    [setTab],
  );
}
