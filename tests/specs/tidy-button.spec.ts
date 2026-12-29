import { expect, test } from "../src/fixtures";

test.describe("Tidy button", () => {
  // CONTROL-1
  test("the tidy button exists", async ({ zen }) => {
    expect(await zen.control.exists()).toBe(true);
    expect((await zen.control.busyState()).label).toBe("🧹 Tidy");
  });

  // CONTROL-2
  test("the tidy button's placement is correct", async ({ zen }) => {
    // Zen shows its Clear control only once there are tabs to clear.
    await zen.tabs.open(3);
    await zen.control.waitForMount();
    const placement = await zen.control.placement();
    test.skip(!placement.hasClear, "this build shows no Clear control");

    expect(placement.isTwin).toBe(true);
    expect(placement.sameParentAsClear).toBe(true);
    expect(placement.immediatelyBeforeClear).toBe(true);
  });

  test("finds Zen's Clear in any language, beside anything else called Clear", async ({
    zen,
  }) => {
    await zen.tabs.open(3);
    const placement = await zen.control.placementWithDecoy("Löschen");
    test.skip(!placement.hasClear, "this build shows no Clear control");

    expect(placement.isTwin).toBe(true);
    expect(placement.immediatelyBeforeClear).toBe(true);
  });

  // CONTROL-6
  test("the tidy twin does not steal Clear's control class", async ({
    zen,
  }) => {
    await zen.tabs.open(3);
    await zen.control.waitForMount();
    const lookup = await zen.control.clearLookup();
    test.skip(!lookup.hasClear, "this build shows no Clear control");

    expect(lookup.tidyHasClearClass).toBe(false);
    expect(lookup.firstMatchIsTidy).toBe(false);
  });
});
