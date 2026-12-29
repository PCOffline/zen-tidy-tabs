import { CONFIG } from "./config.ts";
import { describePlacement } from "./diagnostics.ts";
import { win } from "./env.ts";
import { watchForEmptyGroups } from "./groups.ts";
import { beginLoad } from "./lifecycle.ts";
import { Log } from "./logger.ts";
import { collectTabs } from "./tabs.ts";
import { runTidy } from "./tidy-run.ts";
import { installControl, mountControl } from "./ui/control.ts";
import { installEditor } from "./ui/editor.ts";
import { openSettings } from "./ui/settings.ts";
import { injectStyles } from "./ui/styles.ts";

beginLoad();
injectStyles();
installEditor();
watchForEmptyGroups();
installControl({ onTidy: runTidy, onSettings: openSettings });

win.zenTidyTabs = {
  run: runTidy,
  settings: openSettings,
  mount: mountControl,
  diagnose: describePlacement,
  injectStyles,
  collect: (includeGrouped = true) => collectTabs({ includeGrouped }),
};

if (CONFIG.debug) {
  describePlacement();
}
Log.init.info(
  "Ready — left-click the Tidy control to organize tabs; right-click it for settings.",
);
