import { CONFIG } from "../config.ts";
import { getGroupName } from "../dom.ts";
import { doc, gBrowser } from "../env.ts";
import { dissolveGroup } from "../groups.ts";
import { onTeardown } from "../lifecycle.ts";
import { Log } from "../logger.ts";

let overridesUngroup = false;

/** Zen's own "Ungroup tabs" action is inert, so perform it here (PANEL-4). */
const overrideUngroup = (menu: ZenTabGroupMenu): void => {
  const { panel } = menu;
  if (!panel || overridesUngroup) {
    return;
  }
  const onCommand = (e: Event) => {
    const isUngroup =
      (e.target as Element | null)?.id === CONFIG.panel.ids.ungroup;
    const group = menu.activeGroup;
    if (!isUngroup) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (group) {
      const name = getGroupName(group);
      const count = dissolveGroup(group);
      Log.user.info(`Ungrouped ${count} tab(s) from "${name}".`);
      menu.close();
    }
  };
  panel.addEventListener("command", onCommand, true);
  onTeardown(() => panel.removeEventListener("command", onCommand, true));
  overridesUngroup = true;
};

/** Open Zen's native group edit panel with our corrections applied (SPEC §4). */
export const openNativePanel = (group: ZenTabGroup): void => {
  const menu = gBrowser.tabGroupMenu;
  if (!menu) {
    Log.user.error("This Zen build has no native group edit panel.");
    return;
  }
  // Open first: Zen creates the panel lazily.
  menu.openEditModal(group);
  if (CONFIG.panel.hideSaveAndClose) {
    const button = doc.getElementById(CONFIG.panel.ids.saveAndClose);
    if (button) {
      button.hidden = true;
    }
  }
  if (CONFIG.panel.overrideUngroup) {
    overrideUngroup(menu);
  }
};
