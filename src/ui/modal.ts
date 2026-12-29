import { CONFIG } from "../config.ts";
import { doc } from "../env.ts";
import { onTeardown } from "../lifecycle.ts";
import { make } from "./make.ts";

const FOCUSABLE =
  "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])";

let dismiss: (() => void) | undefined;

const trapFocus = (e: KeyboardEvent, panel: HTMLElement): void => {
  const focusable = [
    ...panel.querySelectorAll<HTMLInputElement>(FOCUSABLE),
  ].filter((el) => !el.disabled && el.offsetParent !== null);
  const active = doc.activeElement;
  const leavingBackward =
    e.shiftKey && (active === focusable[0] || !panel.contains(active));
  const leavingForward = !e.shiftKey && active === focusable.at(-1);
  if (leavingBackward || leavingForward) {
    e.preventDefault();
    focusable.at(leavingBackward ? -1 : 0)?.focus();
  }
};

export const closeModal = (): void => {
  dismiss?.();
};

/**
 * Open a modal, replacing any open one. ✕, Escape, and a press outside the
 * panel close it, and focus stays inside while it is up (SETTINGS-3).
 */
export const openModal = (
  title: string,
): { body: HTMLElement; footer: HTMLElement } => {
  closeModal();

  const overlay = make.el("div", "zen-tidy-tabs-overlay");
  overlay.id = CONFIG.ui.overlayId;
  const panel = make.el("div", "zen-tidy-tabs-modal");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-label", title);

  const header = make.el("div", "zen-tidy-tabs-modal-header");
  const closeButton = make.el("button", "zen-tidy-tabs-modal-close", "✕");
  closeButton.setAttribute("aria-label", "Close");
  closeButton.addEventListener("click", closeModal);
  header.append(
    make.el("div", "zen-tidy-tabs-modal-title", title),
    closeButton,
  );
  const body = make.el("div", "zen-tidy-tabs-modal-body");
  const footer = make.el("div", "zen-tidy-tabs-modal-footer");
  panel.append(header, body, footer);
  overlay.append(panel);

  overlay.addEventListener("mousedown", (e) => {
    if (e.target === overlay) {
      closeModal();
    }
  });
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      closeModal();
    } else if (e.key === "Tab") {
      trapFocus(e, panel);
    }
  };
  doc.addEventListener("keydown", onKeyDown, true);
  dismiss = () => {
    dismiss = undefined;
    doc.removeEventListener("keydown", onKeyDown, true);
    overlay.remove();
  };

  doc.documentElement.append(overlay);
  requestAnimationFrame(() => overlay.classList.add("open"));
  return { body, footer };
};

onTeardown(closeModal);
