import { expect, test } from "../src/fixtures";
import type { ZenDriver } from "../src/zen-driver";

/** Start a tidy of four tabs that waits for `model.release()`. */
const startHeldRun = async (zen: ZenDriver): Promise<void> => {
  await zen.tabs.open(4);
  await zen.model.replyWith(
    { groups: [{ name: "Anything", tabs: [0, 1, 2, 3] }] },
    { hold: true },
  );
  await zen.control.click();
  await zen.model.waitForCall();
};

test.describe("Tidy control across workspaces", () => {
  let home = "";
  let away = "";

  test.beforeEach(async ({ zen }) => {
    home = await zen.workspaces.activeId();
  });

  test.afterEach(async ({ zen }) => {
    await zen.model.restore();
    await zen.workspaces.switchTo(home);
    if (away) {
      await zen.workspaces.remove(away);
      away = "";
    }
  });

  // CONTROL-7
  test("the tidy control follows the active workspace", async ({ zen }) => {
    await zen.tabs.open(3);
    await zen.control.waitInActiveWorkspace();

    away = await zen.workspaces.create("Away");
    expect(await zen.workspaces.activeId()).toBe(away);
    await zen.control.waitInActiveWorkspace();

    await zen.workspaces.switchTo(home);
    expect(await zen.workspaces.activeId()).toBe(home);
    await zen.control.waitInActiveWorkspace();
  });

  // CONTROL-4
  test("the control stays busy when it moves to another workspace", async ({
    zen,
  }) => {
    await startHeldRun(zen);
    away = await zen.workspaces.create("Away");
    await zen.control.waitInActiveWorkspace();

    expect((await zen.control.busyState()).label).toBe("↻ Tidying…");

    await zen.model.release();
    await zen.waitForOutcome();
    expect(await zen.control.busyState()).toEqual({
      label: "🧹 Tidy",
      pointerEvents: "",
    });
  });

  // TIDY-10
  test("a run whose workspace was left fails truthfully", async ({ zen }) => {
    await startHeldRun(zen);
    away = await zen.workspaces.create("Away");
    await zen.model.release();

    expect(await zen.waitForOutcome()).toContain("Tidy failed");
    expect(await zen.notifications.isError()).toBe(true);

    await zen.workspaces.switchTo(home);
    expect(await zen.groups.labels()).toEqual([]);
  });
});
