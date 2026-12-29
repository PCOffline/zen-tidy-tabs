import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { parsePlan } from "../../src/plan.ts";

const TABS = ["a", "b", "c", "d", "e"];

const parse = (groups: unknown, tabs = TABS) =>
  parsePlan(JSON.stringify({ groups }), tabs);

describe("parsePlan", () => {
  test("maps indices back to tabs, in plan order", () => {
    assert.deepEqual(
      parse([
        { name: "Two", tabs: [3, 4] },
        { name: "One", tabs: [2, 0, 1] },
      ]),
      [
        { name: "Two", tabs: ["d", "e"] },
        { name: "One", tabs: ["c", "a", "b"] },
      ],
    );
  });

  test("folds tabs the model omitted into a trailing Other", () => {
    assert.deepEqual(parse([{ name: "Named", tabs: [0, 1] }]), [
      { name: "Named", tabs: ["a", "b"] },
      { name: "Other", tabs: ["c", "d", "e"] },
    ]);
  });

  test("uses a tab only once, whether its index is a number or a string", () => {
    assert.deepEqual(
      parse([
        { name: "First", tabs: [0, "2", 2] },
        { name: "Second", tabs: [2, 0, 1, 3, 4] },
      ]),
      [
        { name: "First", tabs: ["a", "c"] },
        { name: "Second", tabs: ["b", "d", "e"] },
      ],
    );
  });

  test("ignores indices that match no tab", () => {
    assert.deepEqual(
      parse([{ name: "G", tabs: [0, 1, 2, 3, 4, 5, -1, 1.5, null, {}, "x"] }]),
      [{ name: "G", tabs: TABS }],
    );
  });

  test("keeps at most as many single-tab groups as multi-tab groups", () => {
    assert.deepEqual(
      parse([
        { name: "Keep", tabs: [0] },
        { name: "Pair", tabs: [1, 2] },
        { name: "Drop", tabs: [3] },
      ]),
      [
        { name: "Keep", tabs: ["a"] },
        { name: "Pair", tabs: ["b", "c"] },
        { name: "Other", tabs: ["d", "e"] },
      ],
    );
  });

  test("coerces a name that isn't a string and replaces an empty one", () => {
    const names = parse([
      { name: 5, tabs: [0, 1] },
      { name: "  ", tabs: [2, 3, 4] },
    ]).map((group) => group.name);
    assert.deepEqual(names, ["5", "Group"]);
  });

  test("survives malformed entries beside a usable one", () => {
    assert.deepEqual(
      parse([
        null,
        "nonsense",
        { name: "No tabs" },
        { name: "Bad tabs", tabs: 3 },
        { name: "Good", tabs: [0, 1, 2, 3, 4] },
      ]),
      [{ name: "Good", tabs: TABS }],
    );
  });

  test("reads a plan wrapped in a code fence or prose", () => {
    const json = '{"groups":[{"name":"G","tabs":[0,1,2,3,4]}]}';
    for (const reply of [
      `\`\`\`json\n${json}\n\`\`\``,
      `Sure! ${json} Done.`,
    ]) {
      assert.deepEqual(parsePlan(reply, TABS), [{ name: "G", tabs: TABS }]);
    }
  });

  test("throws when the reply isn't JSON", () => {
    assert.throws(() => parsePlan("I can't do that.", TABS), /Could not parse/);
  });
});
