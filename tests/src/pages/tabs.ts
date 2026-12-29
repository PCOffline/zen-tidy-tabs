import type { Chrome } from "../chrome";

/** The tabs open in the window. */
export class TabsPage {
  private readonly chrome: Chrome;

  constructor(chrome: Chrome) {
    this.chrome = chrome;
  }

  /** Open `n` ungrouped tabs titled `<prefix><index>`. */
  async open(n: number, prefix = "Page "): Promise<void> {
    await this.openUrls(
      Array.from({ length: n }, (_, i) => titledPage(`${prefix}${i}`)),
    );
  }

  /** Open ungrouped tabs at exactly these URLs; waits until all are eligible. */
  async openUrls(urls: string[]): Promise<void> {
    await this.chrome.exec((list: string[]) => {
      for (const url of list) {
        gBrowser.addTrustedTab(url);
      }
    }, urls);
    await this.chrome.waitUntil(
      async () => (await this.eligibleCount()) >= urls.length,
      `fewer than ${urls.length} eligible tabs after opening`,
      15_000,
    );
  }

  /**
   * Open one tab of each kind a tidy must skip (TIDY-3): pinned, empty and
   * glance. Resolves to how many were opened.
   */
  openIneligible(): Promise<number> {
    return this.chrome.exec((url: string) => {
      gBrowser.pinTab(gBrowser.addTrustedTab(url));
      const marks = ["zen-empty-tab", "zen-glance-tab"];
      for (const mark of marks) {
        gBrowser.addTrustedTab(url).setAttribute(mark, "true");
      }
      return marks.length + 1;
    }, titledPage("Ineligible"));
  }

  /**
   * Close every tab but two: the startup tab, because closing it hangs
   * driver.quit() for a minute, and Zen's own pinned empty tab, because Zen
   * can't create tabs or groups without it.
   */
  async reset(): Promise<void> {
    await this.chrome.exec(() => {
      // Pinning moves a tab to the front, so the first tab may be a test's own.
      const startup = gBrowser.tabs.find((tab) => !tab.pinned);
      if (!startup) {
        throw new Error("the startup tab is gone");
      }
      gBrowser.selectedTab = startup;
      for (const tab of [...gBrowser.tabs]) {
        const isZensOwn = tab.pinned && tab.hasAttribute("zen-empty-tab");
        if (tab !== startup && !isZensOwn) {
          gBrowser.removeTab(tab, { animate: false });
        }
      }
    });
  }

  /** How many tabs a tidy would send. */
  eligibleCount(): Promise<number> {
    return this.chrome.exec(() => window.zenTidyTabs.collect(true).length);
  }

  /** Every tab in the window, eligible or not. */
  count(): Promise<number> {
    return this.chrome.exec(() => gBrowser.tabs.length);
  }

  /** The address of every open tab. */
  urls(): Promise<string[]> {
    return this.chrome.exec(() =>
      gBrowser.tabs.map((tab) => tab.linkedBrowser?.currentURI?.spec ?? ""),
    );
  }
}

export const titledPage = (title: string): string =>
  `data:text/html,<title>${encodeURIComponent(title)}</title>`;
