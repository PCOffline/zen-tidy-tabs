import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { matchKeptGroups } from "../../src/kept-groups.ts";

/** Groups written as `Name: tabs`, one letter per tab. */
const groups = (...specs: string[]) =>
  specs.map((spec) => {
    const [name = "", tabs = ""] = spec.split(": ");
    return { name, tabs: [...tabs] };
  });

/** Which existing group each planned one keeps, as `planned<existing`. */
const match = (planned: string[], existing: string[]): string[] =>
  [...matchKeptGroups(groups(...planned), groups(...existing))].map(
    ([plan, kept]) => `${plan.name}<${kept.name}`,
  );

describe("matchKeptGroups", () => {
  test("matches a renamed group by its tabs", () => {
    assert.deepEqual(
      match(["Cooking: abcx", "Travel: de"], ["Recipes: abc", "Trips: de"]),
      ["Cooking<Recipes", "Travel<Trips"],
    );
  });

  test("needs more than half of both groups' tabs", () => {
    // Half of the planned group, then half of the existing one.
    assert.deepEqual(match(["New: abxy"], ["Old: ab"]), []);
    assert.deepEqual(match(["New: ab"], ["Old: abxy"]), []);
    assert.deepEqual(match(["New: abx"], ["Old: aby"]), ["New<Old"]);
  });

  test("prefers a match by name", () => {
    assert.deepEqual(
      match([" work : ab", "Play: cd"], ["Play: ab", "Work: cd"]),
      [" work <Work", "Play<Play"],
    );
    // Old's tabs all moved to Work, but Work is already matched.
    assert.deepEqual(match(["Work: abc"], ["Old: abc", "Work: d"]), [
      "Work<Work",
    ]);
  });

  test("matches Other by name only", () => {
    assert.deepEqual(match(["Fresh: abc"], ["Other: abc"]), []);
    assert.deepEqual(match(["Other: abc"], ["Old: abc"]), []);
    assert.deepEqual(match(["Other: abc"], ["other: xyz"]), ["Other<other"]);
  });
});
