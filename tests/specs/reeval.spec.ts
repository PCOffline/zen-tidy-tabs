import { expect, test } from "../src/fixtures";

// RELOAD-1
test.describe("Script re-evaluation", () => {
  test("re-evaluating the script clears a stray inline rename", async ({
    zen,
  }) => {
    const label = "Reload Group";
    await zen.groups.create(label, "blue", 2);
    await zen.badge.startRename(label);
    expect(await zen.badge.isRootMarked()).toBe(true);
    expect(await zen.badge.isLabelHidden(label)).toBe(true);

    await zen.loadScript();

    expect(await zen.badge.hasInput(label)).toBe(false);
    expect(await zen.badge.isLabelHidden(label)).toBe(false);
    expect(await zen.badge.isRootMarked()).toBe(false);
    expect(await zen.groups.labels()).toEqual([label]);
  });
});
