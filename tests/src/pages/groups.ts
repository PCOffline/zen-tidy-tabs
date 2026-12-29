import type { Chrome } from "../chrome";
import { groupSelector, selectors as S } from "../selectors";
import { titledPage } from "./tabs";

/** What {@link GroupsPage.watchForFlicker} saw at its worst. */
export interface FlickerReport {
  /** Most labelled groups on screen at once. */
  maxLabelled: number;
  /** Most groups sharing one label at once. */
  maxDuplicate: number;
  labelsAtPeak: string[];
}

/** Zen's native tab groups, addressed by label. */
export class GroupsPage {
  private readonly chrome: Chrome;

  constructor(chrome: Chrome) {
    this.chrome = chrome;
  }

  /** Create a group of `n` new tabs through Zen's own API. */
  async create(label: string, color: string, n = 2): Promise<void> {
    await this.chrome.exec(
      (name: string, groupColor: string, urls: string[]) => {
        const tabs = urls.map((url) => gBrowser.addTrustedTab(url));
        gBrowser.addTabGroup(tabs, {
          label: name,
          color: groupColor,
          insertBefore: tabs[0],
        });
      },
      label,
      color,
      Array.from({ length: n }, (_, i) => titledPage(`${label} ${i}`)),
    );
    await this.chrome.waitUntil(
      () => this.exists(label),
      `tab group "${label}" did not render`,
      10_000,
    );
  }

  /** Labels of all groups, in sidebar order. */
  labels(): Promise<string[]> {
    return this.chrome.exec(() =>
      [...document.querySelectorAll<ZenTabGroup>("tab-group")].map((group) =>
        (group.label ?? "").trim(),
      ),
    );
  }

  /** Whether the group exists and has rendered its label. */
  exists(label: string): Promise<boolean> {
    return this.chrome.exec(
      (selector: string) => !!document.querySelector(selector),
      `${groupSelector(label)} ${S.groupLabel}`,
    );
  }

  /** How many tabs the group holds; 0 when there is no such group. */
  tabCount(label: string): Promise<number> {
    return this.chrome.exec(
      (selector: string) =>
        document.querySelector<ZenTabGroup>(selector)?.tabs?.length ?? 0,
      groupSelector(label),
    );
  }

  /** The group's colour name; "" when there is no such group. */
  color(label: string): Promise<string> {
    return this.chrome.exec((selector: string) => {
      const group = document.querySelector<ZenTabGroup>(selector);
      return group?.color || group?.getAttribute("color") || "";
    }, groupSelector(label));
  }

  isCollapsed(label: string): Promise<boolean> {
    return this.chrome.exec(
      (selector: string) =>
        !!document.querySelector(selector)?.hasAttribute("collapsed"),
      groupSelector(label),
    );
  }

  /** Close every tab in the group. */
  async closeTabs(label: string): Promise<void> {
    await this.chrome.exec((selector: string) => {
      const group = document.querySelector<ZenTabGroup>(selector);
      for (const tab of [...(group?.tabs ?? [])]) {
        gBrowser.removeTab(tab, { animate: false });
      }
    }, groupSelector(label));
  }

  /** Make Zen refuse to create any group but `exceptLabel`, by returning null. */
  async failToCreate(exceptLabel?: string): Promise<void> {
    await this.chrome.exec((allowed: string | null) => {
      const original = window.__zenTidyTabsAddTabGroup ?? gBrowser.addTabGroup;
      window.__zenTidyTabsAddTabGroup = original;
      gBrowser.addTabGroup = (tabs, options) =>
        options?.label === allowed
          ? original.call(gBrowser, tabs, options)
          : null;
    }, exceptLabel ?? null);
  }

  /** Undo {@link failToCreate} and remove every group. */
  async reset(): Promise<void> {
    await this.chrome.exec(() => {
      if (window.__zenTidyTabsAddTabGroup) {
        gBrowser.addTabGroup = window.__zenTidyTabsAddTabGroup;
        window.__zenTidyTabsAddTabGroup = undefined;
      }
      for (const group of document.querySelectorAll("tab-group")) {
        group.remove();
      }
      // Zen caches the sidebar's items, and would put the next tab beside a
      // group that is gone.
      gBrowser.tabContainer._invalidateCachedTabs?.();
    });
  }

  /** Computed style of the first rendered label (LABEL-1). */
  labelStyle(property: string): Promise<string> {
    return this.chrome.exec(
      (selector: string, name: string) => {
        const label = document.querySelector(selector);
        return label
          ? window.getComputedStyle(label).getPropertyValue(name).trim()
          : "";
      },
      S.groupLabel,
      property,
    );
  }

  /**
   * Record the worst moment of what follows: old groups painted alongside their
   * replacements (TIDY-9). A MutationObserver sees every batch of DOM changes,
   * including states too brief for a later query to catch.
   */
  async watchForFlicker(): Promise<void> {
    await this.chrome.exec(() => {
      const report = {
        maxLabelled: 0,
        maxDuplicate: 1,
        labelsAtPeak: [] as string[],
      };
      const scan = () => {
        const labels = [...document.querySelectorAll<ZenTabGroup>("tab-group")]
          .map((group) => (group.label ?? "").trim())
          .filter(Boolean);
        if (labels.length > report.maxLabelled) {
          report.maxLabelled = labels.length;
          report.labelsAtPeak = labels;
        }
        for (const label of labels) {
          const count = labels.filter((other) => other === label).length;
          report.maxDuplicate = Math.max(report.maxDuplicate, count);
        }
      };
      const observer = new MutationObserver(scan);
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["label"],
      });
      scan();
      window.__zenTidyTabsFlicker = { observer, report };
    });
  }

  /** Stop the watch and report what it saw. */
  stopWatching(): Promise<FlickerReport> {
    return this.chrome.exec(() => {
      const watch = window.__zenTidyTabsFlicker;
      if (!watch) {
        throw new Error("watchForFlicker() was not called");
      }
      watch.observer.disconnect();
      window.__zenTidyTabsFlicker = undefined;
      return watch.report;
    });
  }
}
