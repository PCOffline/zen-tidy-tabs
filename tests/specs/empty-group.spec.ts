import { expect, test } from "../src/fixtures";

// LIFECYCLE-1
test.describe("Empty group cleanup", () => {
  test("a group whose tabs all close is dissolved automatically", async ({
    zen,
  }) => {
    await zen.groups.create("Disposable", "purple", 2);
    await zen.groups.create("Stays", "blue", 2);

    await zen.groups.closeTabs("Disposable");

    await zen.chrome.waitUntil(
      async () => !(await zen.groups.exists("Disposable")),
      "the emptied group was not dissolved",
      10_000,
    );
    expect(await zen.groups.labels()).toEqual(["Stays"]);
  });

  // LIFECYCLE-2
  test("a tab opened right after a group is removed isn't lost", async ({
    zen,
  }) => {
    await zen.groups.create("Ungrouped", "blue", 2);
    await zen.badge.rightClick("Ungrouped");
    await zen.panel.waitForOpen();

    // One chrome call: Zen refreshes its cache a moment later by itself.
    const landed = await zen.chrome.exec(async (ungroupId: string) => {
      document
        .getElementById(ungroupId)
        ?.dispatchEvent(
          new Event("command", { bubbles: true, cancelable: true }),
        );
      // Let everything that reads the cache do so before the tab opens.
      await Promise.resolve();
      const stale = gBrowser.tabContainer.dragAndDropElements.filter(
        (item) => !item.isConnected,
      );
      const tab = gBrowser.addTrustedTab("data:text/html,<title>New</title>");
      return { stale: stale.length, connected: tab.isConnected };
    }, "tabGroupEditor_ungroupTabs");

    expect(landed).toEqual({ stale: 0, connected: true });
  });
});
