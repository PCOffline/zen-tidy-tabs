import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";

const read = (path: string): string =>
  readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

const spec = read("docs/SPEC.md");

/** Source of every test file, by file name. */
const sources = new Map(
  ["tests/unit", "tests/specs"].flatMap((dir) =>
    readdirSync(new URL(`../../${dir}/`, import.meta.url)).map(
      (file): [string, string] => [file, read(`${dir}/${file}`)],
    ),
  ),
);

/** Test titles, with a `${…}` in a title matching any text. */
const titlesIn = (source: string): RegExp[] =>
  [...source.matchAll(/(?:test|describe)\(\s*(["`])(.*?)\1/gs)].map(
    ([, , title = ""]) =>
      new RegExp(
        `^${title
          .split(/\$\{.*?\}/)
          .map(RegExp.escape)
          .join(".+")}$`,
      ),
  );

// SPEC's "Verified by" lines name tests as `file › title`, and `› title` for
// another test in the same file.
describe("docs/SPEC.md", () => {
  test("names only tests that exist", () => {
    const missing: string[] = [];
    for (const [paragraph] of spec.matchAll(/_Verified by:.*?_(?=\n|$)/gs)) {
      let file = "";
      for (const [, named, title = ""] of paragraph
        .replace(/\s+/g, " ")
        .matchAll(/`(\S+\.ts)? ?› (.*?)`/g)) {
        file = named ?? file;
        const titles = titlesIn(sources.get(file) ?? "");
        if (!titles.some((pattern) => pattern.test(title))) {
          missing.push(`${file} › ${title}`);
        }
      }
    }
    assert.deepEqual(missing, []);
  });

  test("gives every clause an ID of its own and a Verified by line", () => {
    const clauses = spec.split(/\n(?=- \*\*[A-Z]+-\d+\*\*)/).slice(1);
    const ids = clauses.map((clause) => clause.match(/[A-Z]+-\d+/)?.[0]);
    assert.deepEqual(ids, [...new Set(ids)]);
    for (const [i, clause] of clauses.entries()) {
      if (!ids[i]?.startsWith("OQ-")) {
        assert.match(clause, /_Verified by:|Unverified/, ids[i]);
      }
    }
  });
});
