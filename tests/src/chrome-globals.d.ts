// State the harness parks on Zen's window between WebDriver calls. Zen's own
// globals are declared in types/zen-browser.d.ts.

/** State of the re-tidy flicker watcher. */
interface ReTidyWatchState {
  maxLabelled: number;
  maxDuplicate: number;
  labelsAtPeak: string[];
  obs?: MutationObserver;
  scan?: () => void;
}

interface Window {
  __zenTidyTabsOrigFetch?: typeof fetch;
  __zenTidyTabsFetchCalls?: number;
  /** Body of the most recent stubbed fetch request (the OpenRouter payload). */
  __zenTidyTabsLastBody?: string | null;
  /** Resolves a deferred fetch stub so the in-flight run can complete. */
  __zenTidyTabsRelease?: () => void;
  __zenTidyReTidyWatch?: ReTidyWatchState;
  /** Original `gBrowser.addTabGroup`, stashed by a spec that stubs creation. */
  __zenTidyTabsOrigAddTabGroup?: ZenBrowser["addTabGroup"];
  /** Original `openTrustedLinkIn`, stashed by the settings key-link spec. */
  __zenTidyTabsOrigOpenLink?: Window["openTrustedLinkIn"];
  /** URL recorded by the stubbed `openTrustedLinkIn` in the key-link spec. */
  __zenTidyTabsOpenedLink?: string | null;
}
