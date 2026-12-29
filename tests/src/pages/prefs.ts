import type { Chrome } from "../chrome";
import { selectors as S } from "../selectors";

/** A usable-looking key, so that runs reach the stubbed model. */
export const STUB_API_KEY = "sk-or-v1-zen-tidy-tabs-test-key";

/** The four `about:config` preferences (SPEC §6), by short name. */
export type PrefName = keyof typeof S.prefs;

const BASELINE: Record<PrefName, string> = {
  apiKey: STUB_API_KEY,
  model: "",
  labelStyle: "filled",
  urlMode: "detailed",
};

export class PrefsPage {
  private readonly chrome: Chrome;

  constructor(chrome: Chrome) {
    this.chrome = chrome;
  }

  read(name: PrefName): Promise<string> {
    return this.chrome.exec(
      (pref: string) => Services.prefs.getStringPref(pref, ""),
      S.prefs[name],
    );
  }

  async write(name: PrefName, value: string): Promise<void> {
    await this.chrome.exec(
      (pref: string, text: string) => {
        Services.prefs.setStringPref(pref, text);
      },
      S.prefs[name],
      value,
    );
  }

  /** Restore the values every test starts from. */
  async reset(): Promise<void> {
    for (const name of Object.keys(BASELINE) as PrefName[]) {
      await this.write(name, BASELINE[name]);
    }
  }
}
