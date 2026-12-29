import { expect, test } from "../src/fixtures";

const PLAN = { groups: [{ name: "Anything", tabs: [0, 1, 2] }] };

// How a URL is shortened for each mode is covered by tab-url.test.ts, and how
// the snapshot is placed in the request by prompt.test.ts.
test.describe("Model snapshot", () => {
  // TIDY-5, TIDY-12
  test("describes each eligible tab, with its group when it has one", async ({
    zen,
  }) => {
    await zen.groups.create("Stable", "blue", 2);
    await zen.tabs.open(2, "Loose ");

    await zen.tidy(PLAN);

    const snapshot = await zen.model.lastSnapshot();
    expect(snapshot.map((tab) => tab.i)).toEqual([0, 1, 2, 3]);
    expect(snapshot.every((tab) => tab.title.length > 0)).toBe(true);
    expect(snapshot.map((tab) => tab.group ?? null).sort()).toEqual([
      "Stable",
      "Stable",
      null,
      null,
    ]);
  });

  // TIDY-5, PREFS-1
  test("the urlmode preference decides what is sent of a tab's address", async ({
    zen,
  }) => {
    const hosts = ["a.example.com", "b.example.org", "c.example.net"];
    await zen.tabs.openUrls(hosts.map((host) => `https://${host}/page?t=s#x`));
    await zen.chrome.waitUntil(
      async () => {
        const urls = await zen.tabs.urls();
        return hosts.every((host) => urls.some((url) => url.includes(host)));
      },
      "the tabs never navigated",
      20_000,
    );

    const detailed = hosts.map((host) => `https://${host}/page`);
    const expected: [string, (string | undefined)[]][] = [
      ["detailed", detailed],
      ["compact", hosts],
      ["minimal", [undefined, undefined, undefined]],
      ["not-a-mode", detailed],
    ];
    for (const [mode, urls] of expected) {
      await zen.prefs.write("urlMode", mode);
      await zen.tidy(PLAN);
      const snapshot = await zen.model.lastSnapshot();
      expect(snapshot.map((tab) => tab.url).sort(), `urlmode ${mode}`).toEqual(
        urls,
      );
    }
  });

  // TIDY-11
  test("collects only the active workspace's tabs", async ({ zen }) => {
    await zen.tabs.open(3);
    // One chrome call, so that Zen can't correct the tags in between.
    const result = await zen.chrome.exec(() => {
      const [untagged, foreign, tagged] = window.zenTidyTabs.collect();
      untagged?.removeAttribute("zen-workspace-id");
      foreign?.setAttribute("zen-workspace-id", "another-workspace");
      const collected = window.zenTidyTabs.collect();
      return [untagged, foreign, tagged].map(
        (tab) => !!tab && collected.includes(tab),
      );
    });
    expect(result, "untagged, foreign, own").toEqual([true, false, true]);
  });
});
