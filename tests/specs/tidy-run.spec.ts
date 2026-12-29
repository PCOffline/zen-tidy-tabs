import { expect, test } from "../src/fixtures";

const PLAN = { groups: [{ name: "Anything", tabs: [0, 1, 2, 3] }] };

/** CONFIG.timing.notifyDurationMs: how long a notification stays up. */
const NOTIFY_DURATION_MS = 6_000;

test.describe("Tidy run", () => {
  // CONTROL-4
  test("the control shows a busy state while a run is in progress", async ({
    zen,
  }) => {
    await zen.tabs.open(4);
    await zen.model.replyWith(PLAN, { hold: true });
    await zen.control.click();
    await zen.model.waitForCall();

    expect(await zen.control.busyState()).toEqual({
      label: "↻ Tidying…",
      pointerEvents: "none",
    });

    await zen.model.release();
    await zen.waitForOutcome();
    expect(await zen.control.busyState()).toEqual({
      label: "🧹 Tidy",
      pointerEvents: "",
    });
  });

  // TIDY-2
  test("ignores a second activation while a run is in progress", async ({
    zen,
  }) => {
    await zen.tabs.open(4);
    await zen.model.replyWith(PLAN, { hold: true });
    await zen.control.click();
    await zen.model.waitForCall();

    // The script's own API, because the busy control takes no clicks.
    await zen.chrome.exec(() => window.zenTidyTabs.run());
    await zen.chrome.exec(() => window.zenTidyTabs.run());

    await zen.model.release();
    await zen.waitForOutcome();
    expect(await zen.model.callCount()).toBe(1);
  });

  // TIDY-1
  test("refuses to run without an API key and notifies", async ({ zen }) => {
    await zen.tabs.open(4);
    await zen.prefs.write("apiKey", "");

    const outcome = await zen.tidy(PLAN);

    expect(outcome).toContain("about:config");
    expect(outcome).toContain("zen-tidy-tabs.apikey");
    expect(await zen.model.callCount()).toBe(0);
    expect(await zen.groups.labels()).toEqual([]);
  });

  // TIDY-10
  test("notifies success with the tab and group counts", async ({ zen }) => {
    await zen.tabs.open(5);

    const outcome = await zen.tidy({
      groups: [
        { name: "One", tabs: [0, 1] },
        { name: "Two", tabs: [2, 3, 4] },
      ],
    });

    expect(outcome).toBe("Sorted 5 tabs into 2 groups.");
    expect(await zen.notifications.isError()).toBe(false);
  });

  // TIDY-10
  test("counts only the tabs that were still there to sort", async ({
    zen,
  }) => {
    await zen.tabs.open(5);
    await zen.model.replyWith(
      {
        groups: [
          { name: "Gone", tabs: [0, 1] },
          { name: "Left", tabs: [2, 3, 4] },
        ],
      },
      { hold: true },
    );
    await zen.control.click();
    await zen.model.waitForCall();
    await zen.chrome.exec(() => {
      for (const tab of window.zenTidyTabs.collect().slice(0, 2)) {
        gBrowser.removeTab(tab, { animate: false });
      }
    });
    await zen.model.release();

    expect(await zen.waitForOutcome()).toBe("Sorted 3 tabs into 1 groups.");
    expect(await zen.groups.labels()).toEqual(["Left"]);
  });

  // TIDY-10
  test("notifies failure when the model call fails", async ({ zen }) => {
    await zen.tabs.open(4);
    await zen.model.failWith(500, "boom");

    const outcome = await zen.tidyAsStubbed();

    expect(outcome).toBe("Tidy failed: OpenRouter 500: boom");
    expect(await zen.notifications.isError()).toBe(true);
    expect(await zen.groups.labels()).toEqual([]);
  });

  // TIDY-10
  test("notifies failure when group creation silently fails", async ({
    zen,
  }) => {
    await zen.tabs.open(4);
    await zen.groups.failToCreate();

    expect(await zen.tidy(PLAN)).toContain("Tidy failed");
    expect(await zen.notifications.isError()).toBe(true);
    expect(await zen.groups.labels()).toEqual([]);
  });

  // TIDY-10
  test("notifies partial outcome when some groups fail to create", async ({
    zen,
  }) => {
    await zen.tabs.open(4);
    await zen.groups.failToCreate("Good");

    const outcome = await zen.tidy({
      groups: [
        { name: "Good", tabs: [0, 1] },
        { name: "Bad", tabs: [2, 3] },
      ],
    });

    expect(outcome).toBe("Tidied into 1 groups; 1 could not be created.");
    expect(await zen.notifications.isError()).toBe(true);
    expect(await zen.groups.labels()).toEqual(["Good"]);
  });

  // TIDY-22
  test("a reply without usable groups fails and changes nothing", async ({
    zen,
  }) => {
    await zen.groups.create("Mine", "blue", 2);
    await zen.tabs.open(2);
    await zen.model.replyWith({ error: "overloaded" });

    expect(await zen.tidyAsStubbed()).toContain("Tidy failed");
    expect(await zen.notifications.isError()).toBe(true);
    expect(await zen.groups.labels()).toEqual(["Mine"]);
    expect(await zen.groups.tabCount("Mine")).toBe(2);
  });

  // TIDY-14
  test("a notification's auto-dismiss never removes a later notification", async ({
    zen,
  }) => {
    // Too few tabs, so every click notifies at once.
    await zen.tidyAsStubbed();
    // Take the first notification away with its dismissal still pending, then
    // put a second in its place halfway through.
    await zen.notifications.clear();
    await zen.chrome.driver.sleep(NOTIFY_DURATION_MS / 2);
    await zen.tidyAsStubbed();

    // Past the first dismissal, before the second.
    await zen.chrome.driver.sleep(NOTIFY_DURATION_MS / 2 + 1_000);
    expect(await zen.notifications.text()).not.toBeNull();
  });
});
