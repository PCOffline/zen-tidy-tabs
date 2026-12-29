import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createPalette } from "../../src/palette.ts";

const COLORS = ["blue", "red", "green"] as const;

const take = (n: number, inUse: string[] = []): string[] => {
  const next = createPalette(COLORS, inUse);
  return Array.from({ length: n }, next);
};

describe("createPalette", () => {
  test("hands out each colour once, in order", () => {
    assert.deepEqual(take(3), ["blue", "red", "green"]);
  });

  test("skips colours already in use", () => {
    assert.deepEqual(take(2, ["blue", "unknown"]), ["red", "green"]);
  });

  test("repeats the palette in order once it runs out", () => {
    assert.deepEqual(take(6, ["red"]), [
      "blue",
      "green",
      "blue",
      "red",
      "green",
      "blue",
    ]);
  });
});
