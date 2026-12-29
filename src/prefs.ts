import { CONFIG } from "./config.ts";
import { Log } from "./logger.ts";

export const URL_MODES = ["detailed", "compact", "minimal"] as const;
export type UrlMode = (typeof URL_MODES)[number];

export const LABEL_STYLES = ["filled", "text"] as const;
export type LabelStyle = (typeof LABEL_STYLES)[number];

export interface Settings {
  apiKey: string;
  /** "" for the default model. */
  model: string;
  labelStyle: LabelStyle;
  urlMode: UrlMode;
}

const read = (name: string): string => {
  try {
    return Services.prefs.getStringPref(name, "");
  } catch {
    // The preference exists but isn't a string.
    return "";
  }
};

const write = (name: string, value: string): void => {
  try {
    Services.prefs.setStringPref(name, value);
  } catch (e) {
    Log.config.error(`Failed to save preference "${name}".`, e);
  }
};

/** The first choice is the default for missing and unrecognised values. */
const oneOf = <T extends string>(
  choices: readonly [T, ...T[]],
  value: string,
): T => choices.find((choice) => choice === value) ?? choices[0];

/** The four `about:config` preferences (SPEC §6). */
export const prefs = {
  apiKey: (): string => read(CONFIG.prefs.apiKey),
  /** The model to use (PREFS-2). */
  model: (): string => prefs.customModel() || CONFIG.api.defaultModel,
  /** The model the user chose; "" when they left it to the default. */
  customModel: (): string => read(CONFIG.prefs.model).trim(),
  labelStyle: (): LabelStyle =>
    oneOf(LABEL_STYLES, read(CONFIG.prefs.labelStyle)),
  urlMode: (): UrlMode => oneOf(URL_MODES, read(CONFIG.prefs.urlMode)),

  save(settings: Settings): void {
    write(CONFIG.prefs.apiKey, settings.apiKey);
    write(CONFIG.prefs.model, settings.model);
    write(CONFIG.prefs.labelStyle, settings.labelStyle);
    write(CONFIG.prefs.urlMode, settings.urlMode);
  },
};
