import { CONFIG } from "./config.ts";
import { doc, gBrowser, win } from "./env.ts";

// ---- tab groups ------------------------------------------------------------
// Zen builds disagree on whether a group's name and colour live on properties
// or attributes, so read either and write both.

export const getGroupName = (group: ZenTabGroup | null | undefined): string =>
  (group?.getAttribute("label") || group?.label || "").trim();

export const getGroupColor = (group: ZenTabGroup): string =>
  group.color ?? group.getAttribute("color") ?? "";

export const getGroupTabs = (group: ZenTabGroup): ZenTab[] => [
  ...(group.tabs ?? group.querySelectorAll<ZenTab>("tab, .tabbrowser-tab")),
];

export const setGroupName = (group: ZenTabGroup, name: string): void => {
  group.label = name;
  group.setAttribute("label", name);
};

export const setGroupColor = (group: ZenTabGroup, color: string): void => {
  group.color = color;
  group.setAttribute("color", color);
};

// ---- workspaces ------------------------------------------------------------

export const activeWorkspaceEl = (): Element | null =>
  win.gZenWorkspaces?.activeWorkspaceElement ??
  doc.querySelector("zen-workspace[active]") ??
  gBrowser.selectedTab?.closest(".zen-workspace-tabs-section") ??
  doc.querySelector("zen-workspace");

export const activeSection = (): Element | null =>
  gBrowser.selectedTab?.closest(".zen-workspace-tabs-section") ??
  doc.querySelector(".zen-workspace-tabs-section[active]") ??
  doc.querySelector(".zen-workspace-tabs-section");

/** The first group, or unpinned and non-essential tab, in a tabs section. */
export const firstNormalNode = (section: Element): Element | null =>
  [...section.querySelectorAll<ZenTab>("tab-group, tab, .tabbrowser-tab")].find(
    (el) =>
      el.matches("tab-group, .tab-group") ||
      !(el.pinned || el.hasAttribute("zen-essential")),
  ) ?? null;

// ---- Zen's Clear control ---------------------------------------------------

const CLEAR_SELECTOR =
  "toolbarbutton, button, label, span, hbox, vbox, toolbaritem, div, image, [label], [tooltiptext]";

const pseudoContent = (el: Element, pseudo: string): string => {
  try {
    return getComputedStyle(el, pseudo).content ?? "";
  } catch {
    return "";
  }
};

/**
 * By Zen's class, whatever the display language, or else by its English text.
 * Some builds render that text through CSS, so childless nodes count too.
 */
export const matchesClear = (el: Element): boolean => {
  const isClear = (text: string | null) =>
    (text ?? "").trim().toLowerCase() === "clear";
  return (
    el.classList.contains(CONFIG.ui.clearButtonClass) ||
    isClear(el.getAttribute("label")) ||
    isClear(el.textContent) ||
    (el.children.length === 0 &&
      ["::before", "::after"].some((pseudo) =>
        /clear/i.test(pseudoContent(el, pseudo)),
      ))
  );
};

/** Every match under `scope`. Reads computed styles, so keep off hot paths. */
export const findClearControls = (scope: ParentNode): Element[] =>
  [...scope.querySelectorAll(CLEAR_SELECTOR)].filter(matchesClear);

/** Zen's Clear control, preferring the active workspace's own (CONTROL-2). */
export const clearControl = (): Element | null => {
  for (const scope of [activeWorkspaceEl(), activeSection(), doc]) {
    const own = scope?.querySelector(`.${CONFIG.ui.clearButtonClass}`);
    if (own) {
      return own;
    }
    for (const el of scope?.querySelectorAll(CLEAR_SELECTOR) ?? []) {
      if (matchesClear(el)) {
        return el;
      }
    }
  }
  return null;
};

/** A short `tag#id.class` description for logs. */
export const describeElement = (el: Element | null | undefined): string => {
  if (!el) {
    return "null";
  }
  const id = el.id ? `#${el.id}` : "";
  const firstClass = el.classList[0] ? `.${el.classList[0]}` : "";
  return el.tagName.toLowerCase() + id + firstClass;
};
