import { useCallback, useEffect, useRef } from "react";

import { findTabByHash, writeTabHash } from "./tab-hash";

/**
 * Keeps a tab in sync with the URL hash: the hash tab opens on mount and on hash changes
 * (Back/Forward, manual edits), and the returned `selectTab` selects a tab and writes its hash.
 * `tabs` must be a stable list of tab names.
 */
export function useHashTab<T extends string>(tabs: readonly T[], setTab: (tab: T) => void) {
  const setTabRef = useRef(setTab);
  // Declared before the hash effect so mount sees the latest setter.
  useEffect(() => {
    setTabRef.current = setTab;
  }, [setTab]);

  useEffect(() => {
    const applyHash = () => {
      const hashTab = findTabByHash(window.location.hash, tabs);
      if (hashTab) setTabRef.current(hashTab as T);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [tabs]);

  return useCallback((tab: T) => {
    setTabRef.current(tab);
    writeTabHash(tab);
  }, []);
}
