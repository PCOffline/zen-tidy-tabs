import { expect, test } from "../src/fixtures";

// LABEL-1
test.describe("Group appearance", () => {
  test("text labelstyle renders an Arc-style text-only badge", async ({
    zen,
  }) => {
    await zen.groups.create("Looks", "blue", 2);
    try {
      await zen.prefs.write("labelStyle", "text");
      await zen.reapplyStyles();
      expect(await zen.groups.labelStyle("background-color")).toBe(
        "rgba(0, 0, 0, 0)",
      );
      expect(await zen.groups.labelStyle("font-weight")).toBe("700");

      // The theme's tab-text colour is readable everywhere; the accent isn't.
      const rule = (await zen.styles()).match(
        /\.tab-group-label\s*\{([^}]*)\}/,
      )?.[1];
      expect(rule).toContain("--toolbox-textcolor");
      expect(rule).not.toContain("--zen-primary-color");
    } finally {
      await zen.prefs.write("labelStyle", "filled");
      await zen.reapplyStyles();
    }
    expect(await zen.styles()).not.toContain("--toolbox-textcolor");
  });

  // PREFS-1
  test("an unrecognised labelstyle keeps Zen's own style", async ({ zen }) => {
    await zen.prefs.write("labelStyle", "not-a-style");
    await zen.reapplyStyles();
    expect(await zen.styles()).not.toContain("--toolbox-textcolor");
  });
});
