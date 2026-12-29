import { expect, test } from "../src/fixtures";

// LIFECYCLE-1
test.describe("Empty group cleanup", () => {
  test("a group whose tabs all close is dissolved automatically", async ({
    zen,
  }) => {
    await zen.groups.create("Disposable", "purple", 2);
    await zen.groups.create("Stays", "blue", 2);

    await zen.groups.closeTabs("Disposable");

    await zen.chrome.waitUntil(
      async () => !(await zen.groups.exists("Disposable")),
      "the emptied group was not dissolved",
      10_000,
    );
    expect(await zen.groups.labels()).toEqual(["Stays"]);
  });
});
