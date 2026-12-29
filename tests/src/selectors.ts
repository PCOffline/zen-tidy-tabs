/**
 * Names the script and the suite must agree on. Deliberately written out, not
 * imported from src/config.ts: a rename that would break a user's userChrome
 * styles should break a test.
 */
export const selectors = {
  controlId: "zen-tidy-tabs-button",
  styleId: "zen-tidy-tabs-style",
  notificationValue: "zen-tidy-tabs-msg",

  overlayId: "zen-tidy-tabs-overlay",
  modal: ".zen-tidy-tabs-modal",
  modalTitle: ".zen-tidy-tabs-modal-title",
  modalClose: ".zen-tidy-tabs-modal-close",
  modalFooter: ".zen-tidy-tabs-modal-footer",
  apiKeyInput: ".zen-tidy-tabs-modal-body .zen-tidy-tabs-input[type=password]",
  modelInput:
    ".zen-tidy-tabs-modal-body .zen-tidy-tabs-input:not([type=password])",
  segment: ".zen-tidy-tabs-seg",
  privacyNote: ".zen-tidy-tabs-privacy-note",
  link: ".zen-tidy-tabs-link",
  primaryButton: ".zen-tidy-tabs-btn.primary",
  ghostButton: ".zen-tidy-tabs-btn.ghost",

  inlineInput: ".zen-tidy-tabs-inline-input",
  editingLabelClass: "zen-tidy-tabs-inline-editing",
  editingRootClass: "zen-tidy-tabs-editing",

  prefs: {
    apiKey: "zen-tidy-tabs.apikey",
    model: "zen-tidy-tabs.model",
    labelStyle: "zen-tidy-tabs.labelstyle",
    urlMode: "zen-tidy-tabs.urlmode",
  },

  // Zen's own
  groupLabel: ".tab-group-label",
  clearControlClass: "zen-workspace-close-unpinned-tabs-button",
} as const;

export const groupSelector = (label: string): string =>
  `tab-group[label=${JSON.stringify(label)}]`;
