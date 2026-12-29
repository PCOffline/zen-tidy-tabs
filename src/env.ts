import { Log } from "./logger.ts";

const resolveBrowserWindow = (): ChromeWindow | null => {
  if (typeof window !== "undefined" && window.gBrowser) {
    return window;
  }
  try {
    const recent = Services.wm.getMostRecentWindow("navigator:browser");
    return recent?.gBrowser ? recent : null;
  } catch (e) {
    Log.init.error(
      "Could not resolve a browser window via Services.wm; gBrowser is unavailable.",
      e,
    );
    return null;
  }
};

const browserWindow = resolveBrowserWindow();
if (!browserWindow) {
  const reason =
    "No window with gBrowser found. Use the Browser Console " +
    "(Ctrl+Shift+J) with devtools.chrome.enabled = true.";
  Log.init.error(`Startup aborted: ${reason}`);
  throw new Error(reason);
}

export const win = browserWindow;
export const doc = browserWindow.document;
export const gBrowser = browserWindow.gBrowser;
