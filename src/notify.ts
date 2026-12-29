import { CONFIG } from "./config.ts";
import { gBrowser } from "./env.ts";
import { Log } from "./logger.ts";

/**
 * Show a message in Zen's notification box. Each notification dismisses only
 * itself (TIDY-14). Best effort: the message is always logged as well.
 */
export const notify = async (
  message: string,
  { isError = false } = {},
): Promise<void> => {
  (isError ? Log.tidy.error : Log.tidy.info)(message);
  try {
    const box = gBrowser.getNotificationBox();
    // Newer Firefox cores resolve the notification asynchronously.
    const note = await box.appendNotification(
      CONFIG.ui.notificationValue,
      {
        label: `Zen Tidy Tabs: ${message}`,
        priority: isError ? box.PRIORITY_WARNING_HIGH : box.PRIORITY_INFO_LOW,
      },
      [],
    );
    if (!note) {
      return;
    }
    setTimeout(() => {
      try {
        box.removeNotification(note);
      } catch {
        // The user already dismissed it.
      }
    }, CONFIG.timing.notifyDurationMs);
  } catch (e) {
    Log.tidy.debug("The notification box is unavailable.", e);
  }
};
