import { expect, test } from "../src/fixtures";

// Real pointer/keyboard input is unreliable headless (popups don't open, native
// clicks miss), so the real-input specs below self-skip there.
const HEADLESS = process.env.ZEN_HEADLESS === "1";

test.describe("Group badge editing", () => {
  // ---- left click: inline rename ------------------------------------------

  test("left-clicking the group badge renames it inline", async ({ zen }) => {
    const original = "Rename Me";
    await zen.groups.create(original, "blue", 2);

    await zen.badge.startRename(original);
    // A left click stays inline; it must never open the native panel.
    expect(await zen.panel.isOpen()).toBe(false);

    const renamed = "Renamed Inline";
    await zen.badge.commit(original, renamed);

    await zen.chrome.waitUntil(
      async () => await zen.groups.exists(renamed),
      `group was not renamed to "${renamed}"`,
    );
    expect(await zen.groups.exists(renamed)).toBe(true);
    expect(await zen.groups.exists(original)).toBe(false);
  });

  // BADGE-3: Enter commits a trimmed name, and rejects an empty/whitespace or
  // unchanged value (the group keeps its name).
  test("Enter trims the name and rejects an empty or unchanged rename", async ({
    zen,
  }) => {
    // Trimmed: surrounding whitespace is stripped on commit.
    await zen.groups.create("Trim Me", "blue", 2);
    await zen.badge.startRename("Trim Me");
    await zen.badge.commit("Trim Me", "  Trimmed  ");
    await zen.chrome.waitUntil(
      async () => await zen.groups.exists("Trimmed"),
      "Enter did not commit the trimmed name",
    );
    expect(await zen.groups.exists("Trimmed")).toBe(true);
    expect(await zen.groups.exists("Trim Me")).toBe(false);

    // Empty/whitespace: rejected; the group keeps its name and leaves edit mode.
    await zen.groups.create("Keep Empty", "red", 2);
    await zen.badge.startRename("Keep Empty");
    await zen.badge.commit("Keep Empty", "   ");
    await zen.badge.waitForNotEditing("Keep Empty");
    expect(
      await zen.groups.exists("Keep Empty"),
      "an empty rename is rejected",
    ).toBe(true);

    // Unchanged: committing the identical name is a no-op.
    await zen.groups.create("No Change", "green", 2);
    await zen.badge.startRename("No Change");
    await zen.badge.commit("No Change", "No Change");
    await zen.badge.waitForNotEditing("No Change");
    expect(
      await zen.groups.exists("No Change"),
      "an unchanged rename is a no-op",
    ).toBe(true);
  });

  // ---- right click: native edit panel -------------------------------------

  test("right-clicking the group badge opens Zen's native edit panel", async ({
    zen,
  }) => {
    const original = "Right Me";
    await zen.groups.create(original, "blue", 2);

    // A right click must never start an inline edit, not even transiently. This
    // is checked synchronously with the gesture (in one chrome call), because
    // the script opens the native panel on a deferred tick and opening it tears
    // a stray inline edit back down -- a later check would miss it and pass
    // while the badge was visibly broken by hand.
    const startedInline = await zen.badge.rightClick(original);
    test.info().annotations.push({
      type: "interaction",
      description: "faithful right-click (full button-2 sequence)",
    });
    expect(startedInline).toBe(false);

    // A single right click opens the real native panel (it used to take two).
    await zen.panel.waitForOpen();
    expect(await zen.panel.isOpen()).toBe(true);
    expect(await zen.badge.hasInput(original)).toBe(false);
  });

  test("right-clicking mid-rename opens the native panel and ends the inline edit", async ({
    zen,
  }) => {
    const original = "Switch To Panel";
    await zen.groups.create(original, "blue", 2);

    // Enter inline edit, then right-click. Mid-rename the badge shows the HTML
    // input (the XUL label is hidden), so the right click lands on the input --
    // it must still hand off to the native panel and tear the inline edit down.
    await zen.badge.startRename(original);

    await zen.badge.rightClickInput(original);
    await zen.panel.waitForOpen();
    expect(await zen.panel.isOpen()).toBe(true);
    expect(await zen.badge.isEditing(original)).toBe(false);
  });

  // PANEL-3: the redundant "Save and close group" action is hidden.
  test("the native panel hides the redundant Save and close group action", async ({
    zen,
  }) => {
    const label = "Save Hidden";
    await zen.groups.create(label, "blue", 2);

    await zen.badge.rightClick(label);
    await zen.panel.waitForOpen();

    // Delete group stays; Save and close group is hidden (same effect for an
    // already-saved group).
    expect(
      await zen.panel.hasAction("tabGroupEditor_deleteGroup"),
      "Delete group must remain available",
    ).toBe(true);
    expect(
      await zen.panel.isActionHidden("tabGroupEditor_saveAndCloseGroup"),
    ).toBe(true);
  });

  // PANEL-4: Ungroup tabs actually ungroups (Zen's native action is inert).
  test("the native panel's Ungroup tabs action ungroups the group and keeps its tabs", async ({
    zen,
  }) => {
    const label = "Ungroup Me";
    await zen.groups.create(label, "blue", 3);
    const eligibleBefore = await zen.tabs.eligibleCount();

    await zen.badge.rightClick(label);
    await zen.panel.waitForOpen();

    await zen.panel.activate("tabGroupEditor_ungroupTabs");

    // The group dissolves...
    await zen.chrome.waitUntil(
      async () => !(await zen.groups.exists(label)),
      `group "${label}" was not ungrouped`,
    );
    expect(await zen.groups.exists(label)).toBe(false);
    // ...but every tab stays open (ungrouped, still eligible to tidy).
    expect(await zen.tabs.eligibleCount()).toBe(eligibleBefore);
  });

  // PANEL-5: with the panel open on Keep, a re-tidy dissolves another group.
  test("the native panel survives the removal of another group", async ({
    zen,
  }) => {
    await zen.groups.create("Keep", "blue", 2);
    await zen.groups.create("Drop", "red", 2);
    await zen.badge.rightClick("Keep");
    await zen.panel.waitForOpen();

    await zen.model.replyWith({
      groups: [{ name: "Keep", tabs: [0, 1, 2, 3] }],
    });
    await zen.chrome.exec(() => window.zenTidyTabs.run());

    expect(await zen.groups.labels()).toEqual(["Keep"]);
    expect(await zen.panel.isOpen()).toBe(true);
  });

  test("the native panel closes with its group", async ({ zen }) => {
    await zen.groups.create("Drop", "red", 2);
    await zen.tabs.open(2);
    await zen.badge.rightClick("Drop");
    await zen.panel.waitForOpen();

    await zen.model.replyWith({
      groups: [{ name: "New", tabs: [0, 1, 2, 3] }],
    });
    await zen.chrome.exec(() => window.zenTidyTabs.run());

    expect(await zen.groups.labels()).toEqual(["New"]);
    await zen.chrome.waitUntil(
      async () => !(await zen.panel.isOpen()),
      "the panel stayed open on a group that is gone",
    );
  });

  // ---- durability: rapid and erratic gestures ------------------------------

  test("spam left-clicks keep the badge inline and never open the panel", async ({
    zen,
  }) => {
    const original = "Spam Left";
    await zen.groups.create(original, "blue", 2);

    await zen.badge.spamClick(original, 12);

    await zen.badge.waitForEditing(original);
    expect(await zen.panel.isOpen()).toBe(false);

    // The badge is still usable: a rename commits cleanly.
    const renamed = "Survived Spam";
    await zen.badge.commit(original, renamed);
    await zen.chrome.waitUntil(
      async () => await zen.groups.exists(renamed),
      `group was not renamed to "${renamed}" after spam clicks`,
    );
    expect(await zen.groups.exists(renamed)).toBe(true);
  });

  test("double left-click stays inline and never opens the panel", async ({
    zen,
  }) => {
    const original = "Double Left";
    await zen.groups.create(original, "blue", 2);

    await zen.badge.doubleClick(original);

    await zen.badge.waitForEditing(original);
    expect(await zen.panel.isOpen()).toBe(false);
    expect(await zen.groups.exists(original)).toBe(true);
  });

  test("clicking the inline input never collapses the group", async ({
    zen,
  }) => {
    // BADGE-8. The second click of a double-click lands on the inline input
    // (the badge is hidden behind it). It must not reach Zen's tab-group
    // handler, which would collapse the group and leave the badge stuck in its
    // collapsed, selected-looking style.
    const original = "No Collapse";
    await zen.groups.create(original, "blue", 2);

    await zen.badge.startRename(original);
    expect(await zen.groups.isCollapsed(original)).toBe(false);

    await zen.badge.clickInput(original);

    await zen.chrome.driver.sleep(200);
    expect(await zen.groups.isCollapsed(original)).toBe(false);
    expect(await zen.badge.isEditing(original)).toBe(true);
  });

  test("erratic alternating clicks never leave a stuck inline edit", async ({
    zen,
  }) => {
    const original = "Erratic";
    await zen.groups.create(original, "blue", 2);

    // 10 alternating left/right gestures. Right-click opens Zen's native panel
    // (covered on its own above); here we only care that hammering the badge
    // never strands it mid-rename.
    await zen.badge.alternateClicks(original, 10);

    await zen.badge.waitForNotEditing(original);
    expect(await zen.badge.isEditing(original)).toBe(false);
    expect(await zen.groups.exists(original)).toBe(true);
  });

  test("inline edit disables window-dragging on the empty sidebar", async ({
    zen,
  }) => {
    // BADGE-7. Zen's empty sidebar (.zen-workspace-empty-space) is a
    // -moz-window-dragging:drag region, so a real click there is taken by the
    // window manager and never reaches the click-away handler -- leaving the
    // edit stuck. While editing, the script marks the chrome root and forces
    // that region to no-drag so a single click still dismisses.
    const original = "Drag Region";
    await zen.groups.create(original, "blue", 2);

    // Baseline: not editing -> no marker.
    expect(await zen.badge.isRootMarked()).toBe(false);

    await zen.badge.click(original);
    await zen.chrome.waitUntil(
      async () => await zen.badge.hasInput(original),
      "badge did not enter inline-edit mode",
    );

    // While editing: the root is marked, so the BADGE-7 rule (present in the
    // injected CSS) now applies to the empty sidebar. Gecko doesn't expose
    // -moz-window-dragging via getComputedStyle, so we verify both halves of the
    // mechanism -- the marker and the rule -- rather than the resolved value.
    expect(await zen.badge.isRootMarked()).toBe(true);
    expect(await zen.badge.hasDragOverrideRule()).toBe(true);

    // After the edit ends, the override is removed.
    await zen.badge.commit(original, "Drag Done");
    await zen.chrome.waitUntil(
      async () => !(await zen.badge.isRootMarked()),
      "inline-edit marker was not cleared after the edit ended",
    );
    expect(await zen.badge.isRootMarked()).toBe(false);
  });

  test("pressing Escape during inline rename keeps the original name", async ({
    zen,
  }) => {
    const original = "Keep Me";
    await zen.groups.create(original, "blue", 2);

    await zen.badge.startRename(original);

    // Type a new name, then abandon the edit with Escape.
    await zen.badge.cancel(original, "Typed But Discarded");

    // Give the commit/blur handlers a beat, then confirm nothing changed.
    await zen.chrome.driver.sleep(400);
    expect(await zen.groups.exists(original)).toBe(true);
    expect(await zen.groups.exists("Typed But Discarded")).toBe(false);
    expect(await zen.badge.isEditing(original)).toBe(false);
  });

  // ---- real pointer + keyboard (headed only) ------------------------------
  // Synthetic events can't reproduce the real-only bugs this rework fixed (a
  // XUL label ignoring focus; a non-focusable click-away failing to blur the
  // HTML input; a right-click mid-edit landing on the input, not the label), so
  // these drive Zen with the actual WebDriver pointer + keyboard. This is the
  // path a person actually takes, and what manual testing exercised.

  test("a real left click + typing renames the group", async ({ zen }) => {
    test.skip(HEADLESS, "needs real pointer/keyboard input");
    const original = "Real Rename";
    await zen.groups.create(original, "blue", 2);

    await zen.badge.realClick(original);
    await zen.badge.realType("Really Renamed");
    await zen.badge.realEnter();

    await zen.chrome.waitUntil(
      async () => await zen.groups.exists("Really Renamed"),
      "a real click + typing did not rename the group",
    );
    expect(await zen.groups.exists("Really Renamed")).toBe(true);
    expect(await zen.groups.exists(original)).toBe(false);
  });

  test("a single real click away saves the inline edit", async ({ zen }) => {
    test.skip(HEADLESS, "needs real pointer input");
    const original = "Click Away";
    await zen.groups.create(original, "blue", 2);

    await zen.badge.realClick(original);
    await zen.badge.waitForEditing(original);

    const renamed = "Saved By Click Away";
    await zen.badge.realType(renamed);

    // One click away is enough to exit; it used to take two.
    await zen.badge.realClickAway();
    await zen.badge.waitForNotEditing(original);
    expect(await zen.badge.isEditing(original)).toBe(false);

    await zen.chrome.waitUntil(
      async () => await zen.groups.exists(renamed),
      "a single real click away did not save the typed name",
    );
    expect(await zen.groups.exists(renamed)).toBe(true);
    expect(await zen.groups.exists(original)).toBe(false);
  });

  test("the inline input hugs its text and grows as you type", async ({
    zen,
  }) => {
    test.skip(HEADLESS, "needs real layout");
    const original = "Hi";
    await zen.groups.create(original, "blue", 2);

    await zen.badge.realClick(original);
    await zen.badge.waitForEditing(original);

    const short = await zen.badge.widths(original);
    // A short name must not balloon the field to the full sidebar width.
    expect(short.input).toBeGreaterThan(0);
    expect(short.input).toBeLessThan(short.strip * 0.6);

    // Typing a longer name grows the field, but it still never overflows.
    await zen.badge.setText(original, "a considerably longer group name");
    const long = await zen.badge.widths(original);
    expect(long.input).toBeGreaterThan(short.input);
    expect(long.input).toBeLessThanOrEqual(long.strip);
  });
});
