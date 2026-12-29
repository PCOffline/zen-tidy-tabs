import type { Chrome } from "../chrome";
import { selectors as S } from "../selectors";

/** The script's notification, of which Zen shows one at a time. */
export class NotificationsPage {
  private readonly chrome: Chrome;

  constructor(chrome: Chrome) {
    this.chrome = chrome;
  }

  /** The notification's message, or null when none is showing. */
  async text(): Promise<string | null> {
    const text = await this.chrome.exec((value: string) => {
      const note = gBrowser
        .getNotificationBox()
        .getNotificationWithValue(value);
      return note
        ? (note.messageText?.textContent ?? note.getAttribute("label") ?? "")
        : null;
    }, S.notificationValue);
    return text?.trim().replace(/^Zen Tidy Tabs: /, "") ?? null;
  }

  /** Whether it is styled as an error; null when none is showing. */
  isError(): Promise<boolean | null> {
    return this.chrome.exec((value: string) => {
      const box = gBrowser.getNotificationBox();
      const priority = box.getNotificationWithValue(value)?.priority;
      return typeof priority === "number"
        ? priority >= (box.PRIORITY_WARNING_LOW ?? 4)
        : null;
    }, S.notificationValue);
  }

  async clear(): Promise<void> {
    await this.chrome.exec((value: string) => {
      const box = gBrowser.getNotificationBox();
      // Bounded: a notification that refuses to go must not hang the suite.
      for (let i = 0; i < 20; i++) {
        const note = box.getNotificationWithValue(value);
        if (!note) {
          return;
        }
        box.removeNotification(note);
      }
    }, S.notificationValue);
  }
}
