import { CONFIG } from "./config.ts";
import {
  activeSection,
  getGroupColor,
  getGroupName,
  getGroupTabs,
  setGroupColor,
  setGroupName,
} from "./dom.ts";
import { doc, gBrowser } from "./env.ts";
import { matchKeptGroups } from "./kept-groups.ts";
import { onTeardown } from "./lifecycle.ts";
import { Log } from "./logger.ts";
import { createPalette } from "./palette.ts";
import { normalizeName, type PlannedGroup } from "./plan.ts";
import { isAlive } from "./tabs.ts";

/** What became of a plan (TIDY-10). Groups left without live tabs count as neither. */
export interface PlanOutcome {
  /** Groups reused in place or newly created. */
  realized: number;
  /** Groups that could not be created. */
  failed: number;
  /** Tabs now in the group the plan gave them. */
  sorted: number;
}

const hasLiveTabs = (group: ZenTabGroup): boolean =>
  getGroupTabs(group).some(isAlive);

const detach = (tabs: ZenTab[]): void => {
  for (const tab of tabs) {
    try {
      gBrowser.ungroupTab(tab);
    } catch (e) {
      Log.groups.warn("Failed to detach a tab from its group.", e);
    }
  }
};

/**
 * Take an empty group out of the sidebar. Not `gBrowser.removeTabGroup`: that
 * closes the native panel whichever group it is open on (PANEL-5).
 */
const removeGroup = (group: ZenTabGroup): void => {
  const menu = gBrowser.tabGroupMenu;
  if (menu?.activeGroup === group) {
    menu.close();
  }
  group.remove();
  // Zen would insert the next tab beside its cached copy (LIFECYCLE-2).
  gBrowser.tabContainer._invalidateCachedTabs?.();
};

/**
 * Remove a group while keeping its tabs open. Returns how many tabs were
 * detached; a group that refuses to let go of a tab is left standing.
 */
export const dissolveGroup = (group: ZenTabGroup): number => {
  const members = getGroupTabs(group).filter(isAlive);
  detach(members);
  if (!hasLiveTabs(group)) {
    removeGroup(group);
  }
  return members.filter((tab) => tab.group !== group).length;
};

/** Some builds ignore the name and colour passed at creation. */
const labelGroup = (group: ZenTabGroup, name: string, color: string): void => {
  try {
    setGroupName(group, name);
    setGroupColor(group, color);
  } catch (e) {
    Log.groups.debug(`Could not label the new group "${name}".`, e);
  }
};

const createGroup = (
  name: string,
  tabs: ZenTab[],
  color: string,
): ZenTabGroup | null => {
  detach(tabs.filter((tab) => tab.group));

  // Zen builds differ in which option shapes they accept; some return null
  // instead of throwing.
  const optionShapes = [
    { label: name, color, insertBefore: tabs[0] },
    { label: name, color },
    { label: name, color, isUserTriggered: true },
  ];
  for (const options of optionShapes) {
    try {
      const group = gBrowser.addTabGroup(tabs, options);
      if (group) {
        labelGroup(group, name, color);
        return group;
      }
    } catch (e) {
      Log.groups.debug(`addTabGroup attempt failed for "${name}".`, e);
    }
  }
  Log.groups.error(`Could not create "${name}" (${tabs.length} tab(s)).`);
  return null;
};

const joinGroup = (group: ZenTabGroup, tabs: ZenTab[]): void => {
  if (tabs.length === 0) {
    return;
  }
  try {
    group.addTabs(tabs);
  } catch (e) {
    Log.groups.warn(`Could not add tabs to "${getGroupName(group)}".`, e);
  }
};

interface ExistingGroup extends PlannedGroup<ZenTab> {
  element: ZenTabGroup;
}

/** The named groups that these tabs are in now, one per name. */
const existingGroups = (tabs: ZenTab[]): ExistingGroup[] => {
  const byName = new Map<string, ExistingGroup>();
  for (const { group } of tabs) {
    const name = getGroupName(group);
    const key = normalizeName(name);
    if (group && key && !byName.has(key)) {
      const members = getGroupTabs(group).filter(isAlive);
      byName.set(key, { name, tabs: members, element: group });
    }
  }
  return [...byName.values()];
};

/**
 * Make the sidebar match the plan. Kept groups stay in place and only gain the
 * tabs they lack (TIDY-7); abandoned groups are dissolved before anything new
 * is built, so old and new are never on screen together (TIDY-9).
 */
export const applyPlan = (plan: PlannedGroup<ZenTab>[]): PlanOutcome => {
  if (typeof gBrowser.addTabGroup !== "function") {
    throw new Error("gBrowser.addTabGroup is unavailable in this Zen build.");
  }
  // Tabs may have closed while the model was thinking.
  const live = plan
    .map(({ name, tabs }) => ({ name, tabs: tabs.filter(isAlive) }))
    .filter((planned) => planned.tabs.length > 0);

  const existing = existingGroups(live.flatMap((planned) => planned.tabs));
  const kept = matchKeptGroups(live, existing);
  const keptGroups = new Set(kept.values());
  for (const group of existing) {
    if (!keptGroups.has(group)) {
      // Blank the label first so the dying group never paints its name again.
      setGroupName(group.element, "");
      dissolveGroup(group.element);
    }
  }

  const nextColor = createPalette(
    CONFIG.grouping.colors,
    [...keptGroups].map((group) => getGroupColor(group.element)),
  );
  const outcome: PlanOutcome = { realized: 0, failed: 0, sorted: 0 };
  for (const planned of live) {
    const { name, tabs } = planned;
    const reused = kept.get(planned);
    if (reused) {
      if (normalizeName(reused.name) !== normalizeName(name)) {
        setGroupName(reused.element, name);
      }
      joinGroup(
        reused.element,
        tabs.filter((tab) => tab.group !== reused.element),
      );
    }
    const group = reused?.element ?? createGroup(name, tabs, nextColor());
    if (group) {
      outcome.realized++;
      outcome.sorted += tabs.filter((tab) => tab.group === group).length;
    } else {
      outcome.failed++;
    }
  }
  return outcome;
};

// ---- empty groups (LIFECYCLE-1) --------------------------------------------

const removeEmptyGroups = (): void => {
  const scope = activeSection() ?? doc;
  for (const group of scope.querySelectorAll<ZenTabGroup>("tab-group")) {
    const isRenaming = group.querySelector(`.${CONFIG.ui.editingLabelClass}`);
    if (!hasLiveTabs(group) && !isRenaming) {
      removeGroup(group);
    }
  }
};

let sweeps: ReturnType<typeof setTimeout>[] = [];

const cancelSweeps = (): void => {
  for (const timer of sweeps) {
    clearTimeout(timer);
  }
};

/**
 * Sweep a few times shortly after a tidy: Zen settles emptied groups
 * asynchronously.
 */
export const sweepEmptyGroupsSoon = (): void => {
  const { emptyCheckDelayMs, emptyCheckIntervalMs, emptyCheckMaxTries } =
    CONFIG.timing;
  cancelSweeps();
  sweeps = Array.from({ length: emptyCheckMaxTries }, (_, i) =>
    setTimeout(removeEmptyGroups, emptyCheckDelayMs + i * emptyCheckIntervalMs),
  );
};

/** Dissolve groups as they empty out, however that happens. */
export const watchForEmptyGroups = (): void => {
  let pending: ReturnType<typeof setTimeout> | undefined;
  const observer = new MutationObserver(() => {
    pending ??= setTimeout(() => {
      pending = undefined;
      removeEmptyGroups();
    }, CONFIG.timing.emptyWatcherDebounceMs);
  });
  observer.observe(
    doc.getElementById("tabbrowser-tabs") ?? doc.documentElement,
    { childList: true, subtree: true },
  );
  onTeardown(() => {
    observer.disconnect();
    clearTimeout(pending);
    cancelSweeps();
  });
};
