import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Builder } from "selenium-webdriver";
import * as firefox from "selenium-webdriver/firefox.js";
import { Chrome } from "./chrome";
import { BadgePage } from "./pages/badge";
import { ControlPage } from "./pages/control";
import { GroupsPage } from "./pages/groups";
import { type GroupingPlan, ModelStub } from "./pages/model";
import { NativePanelPage } from "./pages/native-panel";
import { NotificationsPage } from "./pages/notifications";
import { PrefsPage, STUB_API_KEY } from "./pages/prefs";
import { SettingsPage } from "./pages/settings";
import { TabsPage } from "./pages/tabs";
import { WorkspacesPage } from "./pages/workspaces";
import { selectors as S } from "./selectors";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** The built script under test. */
const SCRIPT_PATH = path.resolve(__dirname, "..", "..", "index.uc.js");

const ZEN_BINARY =
  process.env.ZEN_BINARY ?? "C:\\Program Files\\Zen Browser\\zen.exe";

/**
 * A real Zen with the built script loaded, driven through Marionette's chrome
 * context. Each concern has its own page object; add new gestures and queries
 * there, not here.
 */
export class ZenDriver {
  readonly chrome: Chrome;
  readonly control: ControlPage;
  readonly tabs: TabsPage;
  readonly groups: GroupsPage;
  readonly badge: BadgePage;
  readonly panel: NativePanelPage;
  readonly settings: SettingsPage;
  readonly prefs: PrefsPage;
  readonly model: ModelStub;
  readonly notifications: NotificationsPage;
  readonly workspaces: WorkspacesPage;

  private constructor(driver: firefox.Driver) {
    this.chrome = new Chrome(driver);
    this.control = new ControlPage(this.chrome);
    this.tabs = new TabsPage(this.chrome);
    this.groups = new GroupsPage(this.chrome);
    this.badge = new BadgePage(this.chrome);
    this.panel = new NativePanelPage(this.chrome);
    this.settings = new SettingsPage(this.chrome, this.control);
    this.prefs = new PrefsPage(this.chrome);
    this.model = new ModelStub(this.chrome);
    this.notifications = new NotificationsPage(this.chrome);
    this.workspaces = new WorkspacesPage(this.chrome);
  }

  /** Launch Zen on a throwaway profile and load the script. */
  static async launch(): Promise<ZenDriver> {
    const zen = new ZenDriver(await startZen());
    await zen.chrome.driver.setContext(firefox.Context.CHROME);
    await zen.chrome.waitUntil(
      () => zen.chrome.exec(() => typeof gBrowser?.tabs?.length === "number"),
      "gBrowser was not ready in the chrome window",
      30_000,
    );
    await zen.loadScript();
    await zen.control.waitForMount();
    return zen;
  }

  /** Evaluate the built script in Zen's window, as a script loader would. */
  async loadScript(): Promise<void> {
    await this.chrome.exec(fs.readFileSync(SCRIPT_PATH, "utf8"));
  }

  /**
   * Back to one blank tab, no groups, default preferences and a real `fetch`.
   * Runs before every test, so a spec needs no cleanup of its own for these.
   */
  async reset(): Promise<void> {
    await this.model.restore();
    await this.panel.close();
    await this.settings.pressEscape();
    await this.tabs.reset();
    await this.groups.reset();
    await this.prefs.reset();
    await this.notifications.clear();
  }

  /** Tidy with the model answering `plan`. Resolves to the final notification. */
  async tidy(plan: GroupingPlan): Promise<string> {
    await this.model.replyWith(plan);
    return await this.tidyAsStubbed();
  }

  /** Tidy with the model as it is stubbed now. */
  async tidyAsStubbed(): Promise<string> {
    await this.notifications.clear();
    await this.control.click();
    return await this.waitForOutcome();
  }

  /** Every run ends in exactly one notification (TIDY-10). */
  async waitForOutcome(): Promise<string> {
    let outcome: string | null = null;
    await this.chrome.waitUntil(
      async () => {
        outcome = await this.notifications.text();
        return outcome !== null;
      },
      "the run never notified an outcome",
      20_000,
    );
    return outcome ?? "";
  }

  /** Re-apply the stylesheet after changing the label style preference. */
  async reapplyStyles(): Promise<void> {
    await this.chrome.exec(() => window.zenTidyTabs.injectStyles());
  }

  /** The script's stylesheet. */
  styles(): Promise<string> {
    return this.chrome.exec(
      (id: string) => document.getElementById(id)?.textContent ?? "",
      S.styleId,
    );
  }

  async quit(): Promise<void> {
    await this.chrome.driver.quit().catch(() => undefined);
  }
}

const startZen = async (): Promise<firefox.Driver> => {
  if (!fs.existsSync(ZEN_BINARY)) {
    throw new Error(
      `Zen was not found at "${ZEN_BINARY}". Set ZEN_BINARY to its executable.`,
    );
  }
  const options = new firefox.Options();
  options.setBinary(ZEN_BINARY);
  // Never attach to a Zen that is already running.
  options.addArguments("-no-remote");
  if (process.env.ZEN_HEADLESS === "1") {
    options.addArguments("-headless");
  }
  const preferences: Record<string, string | boolean> = {
    "devtools.chrome.enabled": true,
    "browser.shell.checkDefaultBrowser": false,
    "browser.aboutwelcome.enabled": false,
    "datareporting.policy.dataSubmissionEnabled": false,
    "app.update.enabled": false,
    "app.update.auto": false,
    "zen.welcome-screen.seen": true,
    "zen.watermark.enabled": false,
    [S.prefs.apiKey]: STUB_API_KEY,
  };
  for (const [name, value] of Object.entries(preferences)) {
    options.setPreference(name, value);
  }

  // Selenium Manager can't match a driver to Zen's version number, so supply
  // one. geckodriver >= 0.37 grants chrome access only through its own flag.
  const service = new firefox.ServiceBuilder(await resolveGeckodriver());
  service.addArguments("--allow-system-access");

  return (await new Builder()
    .forBrowser("firefox")
    .setFirefoxOptions(options)
    .setFirefoxService(service)
    .build()) as firefox.Driver;
};

/** GECKODRIVER_PATH if set, else one downloaded once into tests/.geckodriver. */
const resolveGeckodriver = async (): Promise<string> => {
  const override = process.env.GECKODRIVER_PATH;
  if (override && fs.existsSync(override)) {
    return override;
  }
  const { download } = await import("geckodriver");
  const cacheDir = path.resolve(__dirname, "..", ".geckodriver");
  fs.mkdirSync(cacheDir, { recursive: true });
  return await download(undefined, cacheDir);
};
