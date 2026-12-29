import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildMessages } from "../../src/prompt.ts";
import type { TabSnapshot } from "../../src/tabs.ts";

const tabs = (n: number): TabSnapshot[] =>
  Array.from({ length: n }, (_, i) => ({ i, title: `Tab ${i}` }));

const build = (snapshot: TabSnapshot[]): { system: string; user: string } => {
  const [system, user, ...rest] = buildMessages(snapshot);
  assert.equal(system?.role, "system");
  assert.equal(user?.role, "user");
  assert.equal(rest.length, 0);
  return { system: system.content, user: user.content };
};

describe("buildMessages", () => {
  test("caps the group count at clamp(ceil(tabCount / 3), 2, 8)", () => {
    const caps = [
      [3, 2],
      [6, 2],
      [7, 3],
      [24, 8],
      [60, 8],
    ] as const;
    for (const [tabCount, cap] of caps) {
      assert.match(
        build(tabs(tabCount)).system,
        new RegExp(`between 1 and ${cap} groups`),
        `${tabCount} tabs`,
      );
    }
  });

  test("carries the grouping and naming rubric", () => {
    const { system } = build(tabs(4));
    for (const rule of [
      "Group by what the user is DOING",
      "EXPANDABLE CATEGORY",
      "Prefer multi-tab groups",
      "1-3 words, Title Case",
      '"Other" is a LAST RESORT',
      "Use ONLY the titles and URLs given",
      "Every group must be justified by its members",
    ]) {
      assert.ok(system.includes(rule), `missing rule: ${rule}`);
    }
  });

  test("asks to keep existing groups only when there are some", () => {
    const grouped = [...tabs(3), { i: 3, title: "Tab 3", group: "Work" }];
    assert.match(build(grouped).system, /STABILITY.*reuse that exact name/s);
    assert.doesNotMatch(build(tabs(4)).system, /STABILITY/);
  });

  test("puts the snapshot, and only the snapshot, in the user message", () => {
    const snapshot = tabs(3);
    const { system, user } = build(snapshot);
    const json = user.match(/^<tabs>\n(.*)\n<\/tabs>$/s)?.[1] ?? "";
    assert.deepEqual(JSON.parse(json), snapshot);
    assert.ok(!system.includes("Tab 0"));
  });
});
