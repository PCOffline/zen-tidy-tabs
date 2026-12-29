import { CONFIG } from "../config.ts";
import { gBrowser, win } from "../env.ts";
import { Log } from "../logger.ts";
import { notify } from "../notify.ts";
import { prefs, type UrlMode } from "../prefs.ts";
import { make } from "./make.ts";
import { closeModal, openModal } from "./modal.ts";
import { injectStyles } from "./styles.ts";

const KEYS_URL = "https://openrouter.ai/keys";

/** What each mode sends, in the user's terms (SETTINGS-6). */
const PRIVACY_NOTES: Record<UrlMode, string> = {
  detailed:
    "The tab's title and address (without the query string) are sent to the AI.",
  compact: "The tab's title and hostname are sent to the AI.",
  minimal: "Only the tab's title is sent to the AI.",
};

const openKeysPage = (): void => {
  closeModal();
  if (typeof win.openTrustedLinkIn === "function") {
    win.openTrustedLinkIn(KEYS_URL, "tab");
  } else {
    gBrowser.selectedTab = gBrowser.addTrustedTab(KEYS_URL);
  }
};

/** A real link, so the focus trap reaches it (SETTINGS-5). */
const buildKeyHint = (): HTMLElement => {
  const link = make.el("a", "zen-tidy-tabs-link", "openrouter.ai/keys");
  link.href = KEYS_URL;
  // Following the href natively would navigate the browser chrome itself.
  link.addEventListener("click", (e) => {
    e.preventDefault();
    openKeysPage();
  });
  link.addEventListener("keydown", (e) => {
    if (e.key === " ") {
      e.preventDefault();
      openKeysPage();
    }
  });
  const hint = make.el("p", "zen-tidy-tabs-hint");
  hint.append("Key is stored locally. Get one at ", link, ".");
  return hint;
};

/** The settings modal (SPEC §5). */
export const openSettings = (): void => {
  const { body, footer } = openModal("Zen Tidy Tabs Settings");

  const apiKey = make.input(prefs.apiKey(), {
    type: "password",
    placeholder: "sk-or-v1-...",
  });
  const model = make.input(prefs.customModel(), {
    placeholder: CONFIG.api.defaultModel,
  });
  const labelStyle = make.segmented(
    [
      ["filled", "Colored"],
      ["text", "Text only"],
    ],
    prefs.labelStyle(),
  );
  const privacyNote = make.el(
    "p",
    "zen-tidy-tabs-privacy-note",
    PRIVACY_NOTES[prefs.urlMode()],
  );
  const urlMode = make.segmented(
    [
      ["detailed", "Detailed"],
      ["compact", "Compact"],
      ["minimal", "Minimal"],
    ],
    prefs.urlMode(),
    (mode) => {
      privacyNote.textContent = PRIVACY_NOTES[mode];
    },
  );
  body.append(
    make.field("OpenRouter API key", apiKey),
    make.field("Model", model),
    make.field("Group labels", labelStyle.el),
    make.field("Tab info sent to AI", urlMode.el),
    privacyNote,
    buildKeyHint(),
  );

  const save = () => {
    prefs.save({
      apiKey: apiKey.value.trim(),
      model: model.value.trim(),
      labelStyle: labelStyle.value(),
      urlMode: urlMode.value(),
    });
    Log.user.info("Settings saved.");
    injectStyles();
    closeModal();
    notify("Settings saved.");
  };
  footer.append(
    make.el("div", "zen-tidy-tabs-spacer"),
    make.button("Cancel", "ghost", closeModal),
    make.button("Save settings", "primary", save),
  );
  apiKey.focus();
};
