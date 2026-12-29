import { CONFIG } from "../config.ts";
import { doc } from "../env.ts";
import { onTeardown } from "../lifecycle.ts";
import { prefs } from "../prefs.ts";

const THEME = {
  bg: "var(--zen-main-browser-background, #1f1e25)",
  elevated: "var(--zen-colors-tertiary, #2a2833)",
  border: "var(--zen-colors-border, #3a3845)",
  text: "var(--zen-primary-color, #ECECEC)",
  // Deliberately literal: Zen has no neutral muted-text token (issue #8).
  muted: "#9b99a6",
  accent: "var(--zen-primary-color, #6c5ce7)",
};

const BASE_CSS = `
  #${CONFIG.ui.controlId} {
    cursor: pointer;
    color: inherit !important;
    font: inherit !important;
    background: none !important;
    border: none !important;
    box-shadow: none !important;
  }
  #${CONFIG.ui.controlId}::before { content: none !important; }
  #${CONFIG.ui.controlId}.zen-tidy-tabs-fallback {
    display: block !important;
    visibility: visible !important;
    box-sizing: border-box;
    width: calc(100% - 12px);
    margin: 2px 6px;
    padding: 2px 6px;
    text-align: right;
    font-size: 12px;
    color: ${THEME.accent} !important;
    opacity: 0;
    transition: opacity .12s ease;
  }
  .zen-workspace-tabs-section:hover #${CONFIG.ui.controlId}.zen-tidy-tabs-fallback { opacity: .85; }
  #${CONFIG.ui.controlId}.zen-tidy-tabs-fallback:hover { opacity: 1; }

  .zen-tidy-tabs-overlay {
    position: fixed; inset: 0; z-index: 2147483647;
    display: flex; align-items: center; justify-content: center;
    background: rgba(0,0,0,.45);
    -moz-window-dragging: no-drag;
    opacity: 0; transition: opacity .14s ease;
  }
  .zen-tidy-tabs-overlay.open { opacity: 1; }
  .zen-tidy-tabs-modal {
    width: 340px; max-width: calc(100vw - 32px);
    background: ${THEME.bg};
    color: ${THEME.text};
    border: 1px solid ${THEME.border};
    border-radius: 14px;
    box-shadow: 0 18px 48px rgba(0,0,0,.5);
    font: menu;
    overflow: hidden;
    transform: translateY(6px) scale(.985);
    transition: transform .14s ease;
  }
  .zen-tidy-tabs-overlay.open .zen-tidy-tabs-modal { transform: none; }
  .zen-tidy-tabs-modal-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px 16px 10px;
  }
  .zen-tidy-tabs-modal-title { font-size: 14px; font-weight: 600; }
  .zen-tidy-tabs-modal-close {
    all: unset; cursor: pointer; color: ${THEME.muted};
    width: 22px; height: 22px; border-radius: 6px; text-align: center;
  }
  .zen-tidy-tabs-modal-close:hover { background: ${THEME.elevated}; color: ${THEME.text}; }
  .zen-tidy-tabs-modal-body { padding: 4px 16px 8px; display: flex; flex-direction: column; gap: 14px; }
  .zen-tidy-tabs-modal-footer {
    display: flex; align-items: center; gap: 8px;
    padding: 12px 16px 16px;
  }
  .zen-tidy-tabs-spacer { flex: 1; }

  .zen-tidy-tabs-field { display: flex; flex-direction: column; gap: 6px; }
  .zen-tidy-tabs-label { font-size: 11px; color: ${THEME.muted}; font-weight: 600; }
  .zen-tidy-tabs-input {
    all: unset; box-sizing: border-box; width: 100%;
    padding: 8px 10px; font-size: 13px;
    color: ${THEME.text};
    background: ${THEME.elevated};
    border: 1px solid ${THEME.border}; border-radius: 9px;
  }
  .zen-tidy-tabs-input:focus {
    border-color: ${THEME.accent};
  }

  .zen-tidy-tabs-segment {
    display: inline-flex; flex-wrap: wrap; padding: 3px; gap: 3px;
    background: ${THEME.elevated}; border: 1px solid ${THEME.border};
    border-radius: 10px;
  }
  .zen-tidy-tabs-seg {
    all: unset; cursor: pointer; padding: 5px 12px; font-size: 12px;
    color: ${THEME.muted}; border-radius: 7px; text-align: center;
  }
  .zen-tidy-tabs-seg.active { background: ${THEME.accent}; color: #fff; }

  .zen-tidy-tabs-hint { margin: 2px 0 0; font-size: 11px; color: ${THEME.muted}; }
  .zen-tidy-tabs-privacy-note { margin: 2px 0 0; font-size: 13px; line-height: 1.45; color: ${THEME.text}; }
  .zen-tidy-tabs-link { color: ${THEME.accent}; cursor: pointer; text-decoration: underline; }

  .zen-tidy-tabs-btn {
    all: unset; cursor: pointer; padding: 7px 14px; font-size: 13px; font-weight: 600;
    border-radius: 9px; color: ${THEME.text}; background: ${THEME.elevated};
    border: 1px solid ${THEME.border}; text-align: center;
  }
  .zen-tidy-tabs-btn:hover { filter: brightness(1.12); }
  .zen-tidy-tabs-btn.primary { background: ${THEME.accent}; border-color: transparent; color: #fff; }
  .zen-tidy-tabs-btn.ghost { background: transparent; }

  .${CONFIG.ui.inlineInputClass} {
    all: unset;
    box-sizing: border-box;
    min-width: 0; max-width: 100%;
    font: inherit;
    cursor: text;
    caret-color: ${THEME.accent};
  }

  /* BADGE-7: while renaming, stop Zen's empty sidebar from swallowing the mouse press */
  :root.${CONFIG.ui.editingRootClass} .zen-workspace-empty-space {
    -moz-window-dragging: no-drag;
  }
`;

/** Arc-style badges: readable tab text instead of a coloured pill (LABEL-1). */
const TEXT_LABEL_CSS = `
  .tab-group-label {
    background: transparent !important;
    color: var(--toolbox-textcolor, var(--toolbar-color, currentColor)) !important;
    opacity: .9;
    font-weight: 700 !important;
    letter-spacing: .01em;
    text-shadow: none !important;
  }
  .tab-group-label:hover { opacity: 1; }
`;

const currentStyle = (): HTMLElement | null =>
  doc.getElementById(CONFIG.ui.styleId);

/** (Re)apply the stylesheet; call again after a label-style change. */
export const injectStyles = (): void => {
  const style = currentStyle() ?? doc.createElement("style");
  style.id = CONFIG.ui.styleId;
  style.textContent =
    BASE_CSS + (prefs.labelStyle() === "text" ? TEXT_LABEL_CSS : "");
  if (!style.isConnected) {
    (doc.head ?? doc.documentElement).append(style);
    onTeardown(() => currentStyle()?.remove());
  }
};
