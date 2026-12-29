import {
  activeSection,
  clearControl,
  describeElement,
  findClearControls,
  firstNormalNode,
} from "./dom.ts";
import { doc, gBrowser } from "./env.ts";
import { Log } from "./logger.ts";

const MAX_CANDIDATES = 12;
const MAX_ANCESTORS = 8;

const ancestry = (el: Element | null): string => {
  const parts: string[] = [];
  for (let node = el; node && parts.length < MAX_ANCESTORS; ) {
    parts.unshift(describeElement(node));
    node = node.parentElement;
  }
  return parts.join(" > ");
};

/**
 * Log what the script sees around the Tidy control, for bug reports from Zen
 * builds whose sidebar markup differs (`zenTidyTabs.diagnose()`).
 */
export const describePlacement = (): void => {
  const section = activeSection();
  const candidates = findClearControls(doc);
  Log.diagnose.info({
    addTabGroup: typeof gBrowser.addTabGroup,
    openTabs: gBrowser.tabs.length,
    selectedTab: ancestry(gBrowser.selectedTab),
    activeSection: describeElement(section),
    sectionChildren: [...(section?.children ?? [])].map(describeElement),
    firstNormalNode: describeElement(section && firstNormalNode(section)),
    clearControl: describeElement(clearControl()),
    clearCandidates: candidates.slice(0, MAX_CANDIDATES).map(ancestry),
    newTabButton: ancestry(
      doc.querySelector(
        "#tabs-newtab-button, [command='cmd_newNavigatorTab'], .tabs-newtab-button, #vertical-tabs-newtab-button",
      ),
    ),
  });
};
