import { expect, test } from "../src/fixtures";

// TIDY-4: a tidy needs 3 eligible tabs.
test.describe("Minimum tabs", () => {
  for (const count of [1, 2]) {
    test(`refuses to tidy ${count} tab(s) and never calls the model`, async ({
      zen,
    }) => {
      await zen.tabs.open(count);
      expect(await zen.tabs.eligibleCount()).toBe(count);

      const outcome = await zen.tidy({
        groups: [{ name: "Nope", tabs: [0, 1] }],
      });

      expect(outcome).toBe("Need at least 3 tabs to tidy.");
      expect(await zen.model.callCount()).toBe(0);
      expect(await zen.groups.labels()).toEqual([]);
    });
  }

  test("proceeds at exactly the minimum", async ({ zen }) => {
    await zen.tabs.open(3);
    expect(await zen.tabs.eligibleCount()).toBe(3);

    await zen.tidy({ groups: [{ name: "Trio", tabs: [0, 1, 2] }] });

    expect(await zen.model.callCount()).toBe(1);
    expect(await zen.groups.labels()).toEqual(["Trio"]);
  });
});
