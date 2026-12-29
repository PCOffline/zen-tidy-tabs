// The slice of Firefox/Zen chrome that this repo touches. Shared by the script
// (src/) and by the functions the E2E harness injects into Zen (tests/). Add
// members only as they are used.

interface MozServices {
  prefs: {
    getStringPref(name: string, fallback?: string): string;
    setStringPref(name: string, value: string): void;
  };
  wm: { getMostRecentWindow(type: string): ChromeWindow | null };
  scriptSecurityManager: { getSystemPrincipal(): unknown };
}

/** A `<tab>` in the sidebar. */
interface ZenTab extends HTMLElement {
  label?: string;
  pinned: boolean;
  closing: boolean;
  group: ZenTabGroup | null;
  linkedBrowser?: { currentURI?: { spec?: string } | null } | null;
}

/** A native `<tab-group>`. */
interface ZenTabGroup extends HTMLElement {
  label: string;
  color?: string;
  /** Absent on some builds; query the element instead. */
  tabs?: ZenTab[];
  addTabs(tabs: ZenTab[]): void;
}

/** Zen's native group edit panel. */
interface ZenTabGroupMenu {
  /** Created the first time the panel opens. */
  panel?: (HTMLElement & { state: string; hidePopup(): void }) | null;
  activeGroup: ZenTabGroup | null;
  openEditModal(group: ZenTabGroup): void;
  close(): void;
}

interface ZenNotification extends Element {
  label?: string;
  messageText?: { textContent?: string };
  priority?: number;
}

interface ZenNotificationBox {
  PRIORITY_INFO_LOW: number;
  PRIORITY_WARNING_LOW: number;
  PRIORITY_WARNING_HIGH: number;
  appendNotification(
    value: string,
    options: { label: string; priority: number },
    buttons: unknown[],
  ): ZenNotification | Promise<ZenNotification | null>;
  getNotificationWithValue(value: string): ZenNotification | null;
  removeNotification(note: ZenNotification): void;
}

interface AddTabGroupOptions {
  label?: string;
  color?: string;
  insertBefore?: ZenTab;
  isUserTriggered?: boolean;
}

interface ZenBrowser {
  /** Tabs of the active workspace only. */
  tabs: ZenTab[];
  selectedTab: ZenTab;
  tabContainer: {
    /** The sidebar's groups and tabs, cached. */
    dragAndDropElements: Element[];
    _invalidateCachedTabs?(): void;
  };
  tabGroupMenu?: ZenTabGroupMenu | null;
  addTrustedTab(url: string): ZenTab;
  addTab(url: string, options: { triggeringPrincipal: unknown }): ZenTab;
  removeTab(tab: ZenTab, options?: { animate?: boolean }): void;
  pinTab(tab: ZenTab): void;
  addTabGroup(tabs: ZenTab[], options?: AddTabGroupOptions): ZenTabGroup | null;
  ungroupTab(tab: ZenTab): void;
  getNotificationBox(): ZenNotificationBox;
}

interface ZenWorkspace {
  uuid: string;
  name: string;
}

interface ZenWorkspaces {
  activeWorkspace: string;
  /** Null until workspaces have initialised. */
  activeWorkspaceElement: Element | null;
  promiseInitialized: Promise<unknown>;
  addChangeListeners(listener: () => void, options?: { once?: boolean }): void;
  removeChangeListeners(listener: () => void): void;
  /** Also switches to the new workspace unless `dontChange`. */
  createAndSaveWorkspace(
    name?: string,
    icon?: unknown,
    dontChange?: boolean,
  ): Promise<ZenWorkspace>;
  changeWorkspaceWithID(uuid: string): Promise<unknown>;
  getWorkspaces(): ZenWorkspace[];
  removeWorkspace(uuid: string): Promise<unknown> | undefined;
}

/** `window.zenTidyTabs`: manual controls for the Browser Console. */
interface ZenTidyTabsApi {
  run(): Promise<void>;
  settings(): void;
  mount(): boolean;
  diagnose(): void;
  injectStyles(): void;
  collect(includeGrouped?: boolean): ZenTab[];
}

declare const Services: MozServices;
declare const gBrowser: ZenBrowser;
declare const gZenWorkspaces: ZenWorkspaces;

interface Window {
  gBrowser: ZenBrowser;
  gZenWorkspaces?: ZenWorkspaces;
  gZenViewSplitter?: { splitTabs(tabs: ZenTab[], gridType: string): unknown };
  openTrustedLinkIn?: (url: string, where: string) => void;
  zenTidyTabs: ZenTidyTabsApi;
  /** Tears down the load that set it; see src/lifecycle.ts. */
  __zenTidyTabsTeardown?: () => void;
}

type ChromeWindow = Window & typeof globalThis;
