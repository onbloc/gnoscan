import { useCallback, useReducer, useSyncExternalStore } from "react";
import { useRouter } from "next/router";

import { findTabByHash, writeTabHash } from "./tab-hash";

const getHash = () => window.location.hash;
const getServerHash = () => "";

/**
 * A tab kept in the URL hash. The hash is the source of truth: the tab it names shows on mount and after
 * any hash or route change (native hashchange, Next.js hash navigation, Back/Forward), and `defaultTab`
 * shows when the hash names none. Nothing is saved per history entry, so entries that share a
 * `history.state.key` (e.g. a typed "#members" next to the hashless URL) still show their own tab.
 * `selectTab` selects a tab and writes its hash without a new history entry.
 * `tabs` must be a stable list of tab names.
 */
export function useHashTab<T extends string>(tabs: readonly T[], defaultTab: T) {
  const { events } = useRouter();
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  const subscribe = useCallback(
    (notify: () => void) => {
      window.addEventListener("hashchange", notify);
      events.on("routeChangeComplete", notify);
      events.on("hashChangeComplete", notify);
      return () => {
        window.removeEventListener("hashchange", notify);
        events.off("routeChangeComplete", notify);
        events.off("hashChangeComplete", notify);
      };
    },
    [events],
  );
  // The server and hydration render see no hash, so they match the default tab.
  const hash = useSyncExternalStore(subscribe, getHash, getServerHash);

  // replaceState emits no event, so re-render to read the hash just written.
  const selectTab = useCallback((tab: T) => {
    writeTabHash(tab);
    rerender();
  }, []);

  return [(findTabByHash(hash, tabs) as T | null) ?? defaultTab, selectTab] as const;
}
