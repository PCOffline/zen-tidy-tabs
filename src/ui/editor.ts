import { CONFIG } from "../config.ts";
import { getGroupName, setGroupName } from "../dom.ts";
import { doc } from "../env.ts";
import { onTeardown } from "../lifecycle.ts";
import { Log } from "../logger.ts";
import { openNativePanel } from "./native-panel.ts";

const HTML_NS = "http://www.w3.org/1999/xhtml";
const INPUT_SELECTOR = `.${CONFIG.ui.inlineInputClass}`;
const LABEL_SELECTOR = ".tab-group-label";

const TEXT_STYLES = [
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "letter-spacing",
];
/** What makes the input read as the badge itself (BADGE-2). */
const BADGE_STYLES = [
  ...TEXT_STYLES,
  "line-height",
  "color",
  "background-color",
  "background-image",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "border-radius",
  "height",
  "text-align",
  "text-shadow",
];
const CARET_ROOM_PX = 2;
const MIN_WIDTH_PX = 8;

interface InlineEdit {
  label: HTMLElement;
  input: HTMLInputElement;
  /** End the edit, saving the typed name or discarding it. */
  finish(outcome: "save" | "discard"): void;
}

/** At most one edit is open at a time (BADGE-6). */
let activeEdit: InlineEdit | undefined;

const copyStyles = (
  from: CSSStyleDeclaration,
  to: HTMLElement,
  properties: string[],
): void => {
  for (const property of properties) {
    to.style.setProperty(property, from.getPropertyValue(property));
  }
};

/** An input dressed as the badge, sized to its text through a hidden twin. */
const buildInput = (
  label: HTMLElement,
  value: string,
): { input: HTMLInputElement; measure: HTMLElement; fit: () => void } => {
  // The label is XUL; only an HTML-namespaced input is editable beside it.
  const input = doc.createElementNS(HTML_NS, "input") as HTMLInputElement;
  input.className = CONFIG.ui.inlineInputClass;
  input.value = value;
  input.setAttribute("aria-label", "Rename group");
  const measure = doc.createElementNS(HTML_NS, "span") as HTMLElement;
  measure.style.cssText =
    "position: absolute; visibility: hidden; white-space: pre; pointer-events: none;";

  const badge = getComputedStyle(label);
  copyStyles(badge, input, BADGE_STYLES);
  copyStyles(badge, measure, TEXT_STYLES);
  input.style.boxSizing = "content-box";
  input.style.flex = "0 0 auto";

  const fit = () => {
    measure.textContent = input.value;
    const width =
      Math.ceil(measure.getBoundingClientRect().width) + CARET_ROOM_PX;
    input.style.width = `${Math.max(width, MIN_WIDTH_PX)}px`;
  };
  return { input, measure, fit };
};

const rename = (group: ZenTabGroup, from: string, to: string): void => {
  if (!to || to === from) {
    return;
  }
  try {
    setGroupName(group, to);
    Log.user.info(`Renamed group "${from}" to "${to}".`);
  } catch (e) {
    Log.user.error(`Failed to rename group "${from}" to "${to}".`, e);
  }
};

const startInlineEdit = (group: ZenTabGroup, label: HTMLElement): void => {
  if (activeEdit?.label === label) {
    activeEdit.input.focus();
    return;
  }
  activeEdit?.finish("discard");

  const original = getGroupName(group);
  const { input, measure, fit } = buildInput(label, original);
  const root = doc.documentElement;

  const onPressElsewhere = (e: MouseEvent) => {
    if (e.target !== input) {
      finish("save");
    }
  };
  const finish: InlineEdit["finish"] = (outcome) => {
    // Removing the focused input fires blur, which would finish a second time.
    if (activeEdit?.input !== input) {
      return;
    }
    activeEdit = undefined;
    doc.removeEventListener("mousedown", onPressElsewhere, true);
    measure.remove();
    input.remove();
    root.classList.remove(CONFIG.ui.editingRootClass);
    label.style.removeProperty("display");
    label.classList.remove(CONFIG.ui.editingLabelClass);
    if (outcome === "save") {
      rename(group, original, input.value.trim());
    }
  };

  input.addEventListener("input", fit);
  input.addEventListener("blur", () => finish("save"));
  input.addEventListener("keydown", (e) => {
    // Keep typing away from Zen's keyboard shortcuts.
    e.stopPropagation();
    if (e.key === "Enter" || e.key === "Escape") {
      e.preventDefault();
      finish(e.key === "Enter" ? "save" : "discard");
    }
  });
  doc.addEventListener("mousedown", onPressElsewhere, true);

  root.classList.add(CONFIG.ui.editingRootClass);
  label.classList.add(CONFIG.ui.editingLabelClass);
  label.style.display = "none";
  label.before(measure, input);
  fit();
  activeEdit = { label, input, finish };
  input.focus();
  input.select();
};

const groupAt = (el: Element): ZenTabGroup | null =>
  el.closest<ZenTabGroup>("tab-group");

/** Left-click renames in place (SPEC §3) and never reaches Zen's collapse. */
const onClick = (e: MouseEvent): void => {
  const target = e.target as Element;
  if (e.button !== 0) {
    return;
  }
  if (target.closest(INPUT_SELECTOR)) {
    e.stopPropagation();
    return;
  }
  const label = target.closest<HTMLElement>(LABEL_SELECTOR);
  const group = label && groupAt(label);
  if (group) {
    e.preventDefault();
    e.stopPropagation();
    startInlineEdit(group, label);
  }
};

/** Right-click hands off to Zen's native panel (SPEC §4). */
const onContextMenu = (e: MouseEvent): void => {
  const badge = (e.target as Element).closest(
    `${LABEL_SELECTOR}, ${INPUT_SELECTOR}`,
  );
  const group = badge && groupAt(badge);
  if (!group) {
    return;
  }
  e.preventDefault();
  e.stopPropagation();
  activeEdit?.finish("discard");
  // Let the suppressed event finish before opening a popup.
  setTimeout(() => openNativePanel(group), 0);
};

export const installEditor = (): void => {
  doc.addEventListener("click", onClick, true);
  doc.addEventListener("contextmenu", onContextMenu, true);
  onTeardown(() => {
    doc.removeEventListener("click", onClick, true);
    doc.removeEventListener("contextmenu", onContextMenu, true);
    activeEdit?.finish("discard");
  });
};
