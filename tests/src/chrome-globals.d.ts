// State the harness parks on Zen's window between WebDriver calls. Zen's own
// globals are declared in types/zen-browser.d.ts.

interface Window {
  /** Set by pages/model.ts while `fetch` is stubbed. */
  __zenTidyTabsModel?: {
    originalFetch: typeof fetch;
    /** Bodies of the requests made so far. */
    requests: string[];
    release: () => void;
    releaseFirst: () => void;
  };
  /** Set by GroupsPage.watchForFlicker. */
  __zenTidyTabsFlicker?: {
    observer: MutationObserver;
    report: {
      maxLabelled: number;
      maxDuplicate: number;
      labelsAtPeak: string[];
    };
  };
  /** The real `gBrowser.addTabGroup` while GroupsPage.failToCreate is active. */
  __zenTidyTabsAddTabGroup?: ZenBrowser["addTabGroup"];
}
