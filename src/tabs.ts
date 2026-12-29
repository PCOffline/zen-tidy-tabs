import { CONFIG } from "./config.ts";
import { getGroupName } from "./dom.ts";
import { gBrowser, win } from "./env.ts";
import { prefs } from "./prefs.ts";
import { formatTabUrl } from "./tab-url.ts";

/** One tab as the model sees it (TIDY-5); `i` is its index in the plan. */
export interface TabSnapshot {
  i: number;
  title: string;
  url?: string;
  group?: string;
}

const isEligible = (tab: ZenTab): boolean =>
  !(
    tab.pinned ||
    tab.hidden ||
    tab.closing ||
    tab.hasAttribute("zen-empty-tab") ||
    tab.hasAttribute("zen-glance-tab") ||
    // Zen keeps each split view in an unnamed group of its own.
    tab.group?.hasAttribute("split-view-group")
  );

const inActiveWorkspace = (tab: ZenTab): boolean => {
  const active = win.gZenWorkspaces?.activeWorkspace;
  const own = tab.getAttribute("zen-workspace-id");
  // Zen's _shouldShowTab treats an untagged tab as part of the active
  // workspace, so a missing id must not exclude it.
  return !active || !own || own === active;
};

/** Eligible tabs of the active workspace (TIDY-3, TIDY-11, TIDY-12). */
export const collectTabs = ({ includeGrouped = true } = {}): ZenTab[] =>
  gBrowser.tabs.filter(
    (tab) =>
      isEligible(tab) &&
      inActiveWorkspace(tab) &&
      (includeGrouped || !tab.group),
  );

export const isAlive = (tab: ZenTab): boolean =>
  !tab.closing && tab.isConnected && gBrowser.tabs.includes(tab);

export const snapshotTabs = (tabs: ZenTab[]): TabSnapshot[] => {
  const mode = prefs.urlMode();
  return tabs.map((tab, i) => {
    const title = (tab.label ?? "").slice(0, CONFIG.snapshot.titleMax);
    const url = formatTabUrl(tab.linkedBrowser?.currentURI?.spec ?? "", mode);
    const group = getGroupName(tab.group);
    return { i, title, ...(url && { url }), ...(group && { group }) };
  });
};
