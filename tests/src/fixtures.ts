import { test as base, expect } from "@playwright/test";
import { ZenDriver } from "./zen-driver";

/**
 * One Zen per worker, reset before every test. Tests in a worker run one after
 * another, so a spec never has to undo what {@link ZenDriver.reset} covers.
 */
// biome-ignore lint/suspicious/noConfusingVoidType: `void` is the idiomatic fixture-value type for a Playwright autouse fixture that provides nothing.
export const test = base.extend<{ resetState: void }, { zen: ZenDriver }>({
  zen: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright detects fixture dependencies from this destructuring pattern; this fixture has none.
    async ({}, use) => {
      const zen = await ZenDriver.launch();
      await use(zen);
      await zen.quit();
    },
    { scope: "worker" },
  ],
  resetState: [
    async ({ zen }, use) => {
      await zen.reset();
      await use();
    },
    { auto: true },
  ],
});

export { expect };
