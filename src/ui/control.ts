import { CONFIG } from "../config.ts";
import {
  activeSection,
  activeWorkspaceEl,
  clearControl,
  describeElement,
  firstNormalNode,
  matchesClear,
} from "../dom.ts";
import { doc, win } from "../env.ts";
import { onTeardown } from "../lifecycle.ts";
import { Log } from "../logger.ts";

interface ControlHandlers {
  /** Left-click or XUL command (CONTROL-3). */
  onTidy(): void;
  /** Right-click (CONTROL-5). */
  onSettings(): void;
}

let handlers: ControlHandlers | undefined;
let isBusy = false;
let followingWorkspaces = false;

const currentControl = (): HTMLElement | null =>
  doc.getElementById(CONFIG.ui.controlId);

/** Applied to every control built, as a move rebuilds it (CONTROL-4). */
const showState = (el: HTMLElement): void => {
  const label = isBusy ? CONFIG.ui.busyLabel : CONFIG.ui.label;
  el.textContent = label;
  el.setAttribute("label", label);
  el.style.pointerEvents = isBusy ? "none" : "";
};

/** A twin copies Clear's element type and classes to inherit Zen's styling. */
const buildControl = (clear: Element | null): HTMLElement => {
  const el = doc.createElement(clear?.tagName ?? "span");
  el.id = CONFIG.ui.controlId;
  showState(el);
  el.setAttribute("tooltiptext", CONFIG.ui.tooltip);
  el.title = CONFIG.ui.tooltip;
  if (clear) {
    el.className = clear.className;
    // Zen finds the real Clear control by this class (CONTROL-6).
    el.classList.remove(CONFIG.ui.clearButtonClass);
    el.dataset.twin = "1";
  } else {
    el.className = "zen-tidy-tabs-fallback";
  }

  const on = (type: string, handle: () => void) =>
    el.addEventListener(type, (e) => {
      e.preventDefault();
      e.stopPropagation();
      handle();
    });
  on("click", () => handlers?.onTidy());
  on("command", () => handlers?.onTidy());
  on("contextmenu", () => handlers?.onSettings());
  return el;
};

/** Cheap enough for every mouseover: inspects one sibling, no DOM sweep. */
const isTwinInPlace = (): boolean => {
  const el = currentControl();
  return (
    el?.dataset.twin === "1" &&
    el.nextElementSibling !== null &&
    matchesClear(el.nextElementSibling) &&
    (activeWorkspaceEl()?.contains(el) ?? false)
  );
};

const placeTwin = (): boolean => {
  if (isTwinInPlace()) {
    return true;
  }
  const clear = clearControl();
  if (!clear) {
    return false;
  }
  currentControl()?.remove();
  clear.before(buildControl(clear));
  Log.dom.info(`Tidy control mounted beside ${describeElement(clear)}.`);
  return true;
};

const placeFallback = (): boolean => {
  const section = activeSection();
  const existing = currentControl();
  if (existing && (!section || section.contains(existing))) {
    return true;
  }
  existing?.remove();
  const anchor = section && firstNormalNode(section);
  anchor?.before(buildControl(null));
  return Boolean(anchor);
};

/** Zen's workspace API appears some time after startup, so mounts retry this. */
const followActiveWorkspace = (): void => {
  const workspaces = win.gZenWorkspaces;
  if (
    followingWorkspaces ||
    typeof workspaces?.addChangeListeners !== "function"
  ) {
    return;
  }
  const listener = () => {
    mountControl();
  };
  workspaces.addChangeListeners(listener, { once: false });
  onTeardown(() => workspaces.removeChangeListeners(listener));
  followingWorkspaces = true;
};

/**
 * Put the Tidy control in the active workspace, beside Clear when there is one
 * (CONTROL-2, CONTROL-7). Idempotent; false means Zen isn't ready for it yet.
 */
export const mountControl = (): boolean => {
  followActiveWorkspace();
  return placeTwin() || placeFallback();
};

/** Mount the control and keep it mounted for the life of this load. */
export const installControl = (controlHandlers: ControlHandlers): void => {
  handlers = controlHandlers;
  onTeardown(() => currentControl()?.remove());

  // Clear can appear at any time, always before the pointer can reach it.
  const onMouseOver = () => {
    placeTwin();
  };
  const root = doc.documentElement;
  root.addEventListener("mouseover", onMouseOver, true);
  onTeardown(() => root.removeEventListener("mouseover", onMouseOver, true));

  if (mountControl()) {
    return;
  }
  const { mountRetryMs, mountMaxAttempts } = CONFIG.timing;
  let attempts = 0;
  const timer = setInterval(() => {
    const mounted = mountControl();
    if (mounted || ++attempts >= mountMaxAttempts) {
      clearInterval(timer);
    }
    if (!mounted && attempts >= mountMaxAttempts) {
      Log.dom.warn(
        "Tidy control not placed yet; it will appear when you hover the tab separator.",
      );
    }
  }, mountRetryMs);
  onTeardown(() => clearInterval(timer));
};

/** Show whether a run is in progress (CONTROL-4). */
export const setBusy = (busy: boolean): void => {
  isBusy = busy;
  const el = currentControl();
  if (el) {
    showState(el);
  }
};
