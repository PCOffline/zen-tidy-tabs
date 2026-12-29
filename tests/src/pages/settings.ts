import type { Chrome } from "../chrome";
import { selectors as S } from "../selectors";
import type { ControlPage } from "./control";

/** The settings modal (SPEC §5). */
export class SettingsPage {
  private readonly chrome: Chrome;
  private readonly control: ControlPage;

  constructor(chrome: Chrome, control: ControlPage) {
    this.chrome = chrome;
    this.control = control;
  }

  /** Right-click the Tidy control and wait for the modal. */
  async open(): Promise<void> {
    await this.control.rightClick();
    await this.chrome.waitUntil(
      () => this.isOpen(),
      "the settings modal did not open",
      10_000,
    );
  }

  isOpen(): Promise<boolean> {
    return this.chrome.exec(
      (id: string) => !!document.getElementById(id),
      S.overlayId,
    );
  }

  async waitForClosed(): Promise<void> {
    await this.chrome.waitUntil(
      async () => !(await this.isOpen()),
      "the settings modal did not close",
      10_000,
    );
  }

  title(): Promise<string> {
    return this.textOf(S.modalTitle);
  }

  // ---- fields ------------------------------------------------------------

  /** The API key must be a password input, or these find nothing. */
  async fill(values: { apiKey?: string; model?: string }): Promise<void> {
    await this.chrome.exec(
      (keySel: string, modelSel: string, texts: (string | null)[]) => {
        for (const [i, selector] of [keySel, modelSel].entries()) {
          const input = document.querySelector<HTMLInputElement>(selector);
          const text = texts[i];
          if (!input) {
            throw new Error(`no settings field at ${selector}`);
          }
          if (typeof text === "string") {
            input.value = text;
            input.dispatchEvent(new Event("input", { bubbles: true }));
          }
        }
      },
      S.apiKeyInput,
      S.modelInput,
      [values.apiKey ?? null, values.model ?? null],
    );
  }

  values(): Promise<{ apiKey?: string; model?: string }> {
    return this.chrome.exec(
      (keySel: string, modelSel: string) => ({
        apiKey: document.querySelector<HTMLInputElement>(keySel)?.value,
        model: document.querySelector<HTMLInputElement>(modelSel)?.value,
      }),
      S.apiKeyInput,
      S.modelInput,
    );
  }

  /** Pick the segmented-control option with this text. */
  async choose(option: string): Promise<void> {
    await this.chrome.exec(
      (selector: string, wanted: string) => {
        const button = [
          ...document.querySelectorAll<HTMLElement>(selector),
        ].find((el) => el.textContent?.trim() === wanted);
        if (!button) {
          throw new Error(`no option "${wanted}"`);
        }
        button.click();
      },
      S.segment,
      option,
    );
  }

  /** The selected option of every segmented control. */
  choices(): Promise<string[]> {
    return this.textsOf(`${S.segment}.active`);
  }

  /** Every privacy note on show; there should be one (SETTINGS-6). */
  privacyNotes(): Promise<string[]> {
    return this.textsOf(S.privacyNote);
  }

  // ---- ways out ----------------------------------------------------------

  save(): Promise<void> {
    return this.clickOn(`${S.modalFooter} ${S.primaryButton}`);
  }

  cancel(): Promise<void> {
    return this.clickOn(`${S.modalFooter} ${S.ghostButton}`);
  }

  clickClose(): Promise<void> {
    return this.clickOn(S.modalClose);
  }

  async clickOutside(): Promise<void> {
    await this.chrome.exec((id: string) => {
      document
        .getElementById(id)
        ?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    }, S.overlayId);
  }

  async pressEscape(): Promise<void> {
    await this.chrome.exec(() => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        }),
      );
    });
  }

  // ---- focus and links ---------------------------------------------------

  /** Whether Tab wraps from the last control to the first, and back. */
  focusTrap(): Promise<{ forward: boolean; backward: boolean }> {
    return this.chrome.exec((selector: string) => {
      const focusable = [
        ...document.querySelectorAll<HTMLElement>(
          `${selector} :is(button, [href], input)`,
        ),
      ].filter((el) => el.offsetParent !== null);
      const first = focusable.at(0);
      const last = focusable.at(-1);
      const tabFrom = (el: HTMLElement | undefined, shiftKey: boolean) => {
        el?.focus();
        document.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Tab",
            shiftKey,
            bubbles: true,
            cancelable: true,
          }),
        );
        return document.activeElement;
      };
      return {
        forward: first !== last && tabFrom(last, false) === first,
        backward: first !== last && tabFrom(first, true) === last,
      };
    }, S.modal);
  }

  /** The key-help link's `href`, or null if it isn't a real link. */
  keyLinkHref(): Promise<string | null> {
    return this.chrome.exec(
      (selector: string) =>
        document.querySelector(selector)?.getAttribute("href") ?? null,
      `a${S.link}`,
    );
  }

  /**
   * Focus the key-help link and press Space. Resolves to the address the
   * script asked Zen to open, without opening it.
   */
  pressSpaceOnKeyLink(): Promise<string | null> {
    return this.chrome.exec((selector: string) => {
      const link = document.querySelector<HTMLElement>(selector);
      const original = window.openTrustedLinkIn;
      let opened: string | null = null;
      window.openTrustedLinkIn = (url: string) => {
        opened = url;
      };
      try {
        link?.focus();
        document.activeElement?.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: " ",
            bubbles: true,
            cancelable: true,
          }),
        );
      } finally {
        window.openTrustedLinkIn = original;
      }
      return opened;
    }, S.link);
  }

  // ------------------------------------------------------------------------

  private async clickOn(selector: string): Promise<void> {
    await this.chrome.exec((css: string) => {
      const el = document.querySelector<HTMLElement>(css);
      if (!el) {
        throw new Error(`nothing to click at ${css}`);
      }
      el.click();
    }, selector);
  }

  private async textOf(selector: string): Promise<string> {
    return (await this.textsOf(selector))[0] ?? "";
  }

  private textsOf(selector: string): Promise<string[]> {
    return this.chrome.exec(
      (css: string) =>
        [...document.querySelectorAll(css)].map((el) =>
          (el.textContent ?? "").trim(),
        ),
      selector,
    );
  }
}
