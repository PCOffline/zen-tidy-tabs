import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { formatTabUrl } from "../../src/tab-url.ts";

const URL = "https://sub.example.com/path/page?token=secret#section";

describe("formatTabUrl", () => {
  test("detailed sends scheme, host and path", () => {
    assert.equal(
      formatTabUrl(URL, "detailed"),
      "https://sub.example.com/path/page",
    );
    assert.equal(
      formatTabUrl("https://example.com/a#x?y=1", "detailed"),
      "https://example.com/a",
    );
  });

  test("never sends a user name or password", () => {
    const address = "https://user:p%40ss@example.com:8080/a@b";
    assert.equal(
      formatTabUrl(address, "detailed"),
      "https://example.com:8080/a@b",
    );
    assert.equal(formatTabUrl(address, "compact"), "example.com");
  });

  test("compact sends the hostname only", () => {
    assert.equal(formatTabUrl(URL, "compact"), "sub.example.com");
  });

  test("minimal sends nothing", () => {
    assert.equal(formatTabUrl(URL, "minimal"), "");
  });

  test("sends nothing for a tab without a usable address", () => {
    assert.equal(formatTabUrl("", "detailed"), "");
    assert.equal(formatTabUrl("not a url", "compact"), "");
  });

  test("truncates a very long address", () => {
    const long = `https://example.com/${"x".repeat(500)}`;
    assert.equal(formatTabUrl(long, "detailed").length, 120);
  });
});
