import type { Chrome } from "../chrome";

/** Zen's own group edit panel (SPEC §4). One panel serves the whole window. */
export class NativePanelPage {
  private readonly chrome: Chrome;

  constructor(chrome: Chrome) {
    this.chrome = chrome;
  }

  /** The panel's real popup state; null before Zen first creates it. */
  private state(): Promise<string | null> {
    return this.chrome.exec(() => gBrowser.tabGroupMenu?.panel?.state ?? null);
  }

  async isOpen(): Promise<boolean> {
    return (await this.state()) === "open";
  }

  async waitForOpen(): Promise<void> {
    await this.chrome.waitUntil(
      () => this.isOpen(),
      "Zen's native group edit panel did not open",
    );
  }

  /**
   * Close the panel and wait until it is fully closed: while it is still
   * "hiding", Zen silently ignores a request to open it again.
   */
  async close(): Promise<void> {
    await this.chrome.exec(() => gBrowser.tabGroupMenu?.panel?.hidePopup());
    await this.chrome.waitUntil(async () => {
      const state = await this.state();
      return state === null || state === "closed";
    }, "Zen's native group edit panel did not fully close");
  }

  /** Whether an action button, by element id, exists. */
  hasAction(id: string): Promise<boolean> {
    return this.chrome.exec(
      (buttonId: string) => !!document.getElementById(buttonId),
      id,
    );
  }

  isActionHidden(id: string): Promise<boolean> {
    return this.chrome.exec(
      (buttonId: string) => document.getElementById(buttonId)?.hidden === true,
      id,
    );
  }

  /** Fire the `command` event that activating the action would. */
  async activate(id: string): Promise<void> {
    await this.chrome.exec((buttonId: string) => {
      document
        .getElementById(buttonId)
        ?.dispatchEvent(
          new Event("command", { bubbles: true, cancelable: true }),
        );
    }, id);
  }
}
