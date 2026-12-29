import { expect, test } from "../src/fixtures";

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
});
