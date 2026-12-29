import { expect, test } from "../src/fixtures";

test.describe("Tidying", () => {
  // TIDY-3
  test("collecting skips pinned, empty, and glance tabs", async ({ zen }) => {
    await zen.tabs.open(4);
    const eligible = await zen.tabs.eligibleCount();
    const total = await zen.tabs.count();

    const added = await zen.tabs.openIneligible();

    expect(await zen.tabs.count()).toBe(total + added);
    expect(await zen.tabs.eligibleCount()).toBe(eligible);
  });

  // CONTROL-3, TIDY-8
  test("tidying the tabs actually works", async ({ zen }) => {
    await zen.tabs.open(5);

    await zen.tidy({
      groups: [
        { name: "Research", tabs: [0, 1] },
        { name: "Reading", tabs: [2, 3] },
      ],
    });

    expect(await zen.groups.labels()).toEqual(["Research", "Reading", "Other"]);
    expect(await zen.groups.tabCount("Research")).toBe(2);
    expect(await zen.groups.tabCount("Reading")).toBe(2);
    expect(await zen.groups.tabCount("Other"), "the omitted tab").toBe(1);
  });

  // TIDY-7, TIDY-9, TIDY-12
  test("re-tidying never paints the old groups beneath the new ones", async ({
    zen,
  }) => {
    await zen.tabs.open(6);
    await zen.tidy({
      groups: [
        { name: "Research", tabs: [0, 1, 2] },
        { name: "Reading", tabs: [3, 4, 5] },
      ],
    });

    await zen.groups.watchForFlicker();
    await zen.tidy({
      groups: [
        { name: "Work", tabs: [0, 1, 2] },
        { name: "Personal", tabs: [3, 4, 5] },
      ],
    });
    const worst = await zen.groups.stopWatching();

    expect(await zen.groups.labels()).toEqual(["Work", "Personal"]);
    expect(
      worst.maxLabelled,
      `labels on screen at the worst moment: ${worst.labelsAtPeak.join(", ")}`,
    ).toBeLessThanOrEqual(2);
    expect(worst.maxDuplicate, "no label is ever on screen twice").toBe(1);
  });

  // TIDY-7
  test("a re-tidy keeps a name-matched group in place (position + colour)", async ({
    zen,
  }) => {
    await zen.tabs.open(5);
    await zen.tidy({
      groups: [
        { name: "First", tabs: [0, 1] },
        { name: "Keep", tabs: [2, 3, 4] },
      ],
    });
    const color = await zen.groups.color("Keep");
    expect(color).not.toBe("");

    // Matched by name whatever its case; one tab moves in.
    await zen.tidy({
      groups: [
        { name: " keep ", tabs: [1, 2, 3, 4] },
        { name: "First", tabs: [0] },
      ],
    });

    expect(await zen.groups.labels()).toEqual(["First", "Keep"]);
    expect(await zen.groups.color("Keep")).toBe(color);
    expect(await zen.groups.tabCount("Keep")).toBe(4);
    expect(await zen.groups.tabCount("First")).toBe(1);
  });

  // TIDY-19
  test("a re-tidy never gives a new group a kept group's colour", async ({
    zen,
  }) => {
    await zen.tabs.open(6);
    await zen.tidy({
      groups: [
        { name: "Keep", tabs: [0, 1, 2] },
        { name: "Temp", tabs: [3, 4, 5] },
      ],
    });

    // Keep holds the palette's first colour, and Fresh comes before it.
    await zen.tidy({
      groups: [
        { name: "Fresh", tabs: [3, 4, 5] },
        { name: "Keep", tabs: [0, 1, 2] },
      ],
    });

    const fresh = await zen.groups.color("Fresh");
    expect(fresh).not.toBe("");
    expect(fresh).not.toBe(await zen.groups.color("Keep"));
  });
});
