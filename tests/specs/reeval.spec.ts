import { expect, test } from "../src/fixtures";
import { selectors } from "../src/selectors";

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

  test("re-evaluating the script replaces the control", async ({ zen }) => {
    await zen.chrome.exec((id: string) => {
      document.getElementById(id)?.setAttribute("from-old-load", "");
    }, selectors.controlId);

    await zen.loadScript();
    await zen.control.waitForMount();

    const controls = await zen.chrome.exec(
      (id: string) =>
        [...document.querySelectorAll(`#${id}`)].map((el) =>
          el.hasAttribute("from-old-load"),
        ),
      selectors.controlId,
    );
    expect(controls, "one control, and not the old one").toEqual([false]);
  });

  test("re-evaluating the script closes the settings modal", async ({
    zen,
  }) => {
    await zen.settings.open();
    await zen.loadScript();
    expect(await zen.settings.isOpen()).toBe(false);
  });
});
