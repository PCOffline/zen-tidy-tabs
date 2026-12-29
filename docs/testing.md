# Testing

The tests verify the clauses in [`SPEC.md`](./SPEC.md); each clause names its tests on a
`Verified by` line, and a unit test checks that those names exist. There are two tiers
([why](./adr/0002-two-test-tiers.md)):

| Tier | Where | Covers | Needs |
|---|---|---|---|
| Unit | `tests/unit/*.test.ts` | Rules: plans, prompts, URLs, colours, API failures | Node |
| E2E | `tests/specs/*.spec.ts` | Everything in the sidebar | Zen |

If a test can be a unit test, make it one.

## Setup

- Node.js 24 or later, then `npm ci`.
- For E2E, an installed [Zen Browser](https://zen-browser.app/), with `ZEN_BINARY` set to its
  executable. `geckodriver` is downloaded on first use into `tests/.geckodriver`.

Without a display (a container, CI), prefix the headed commands with `xvfb-run -a`.

## Commands

Run these from the repository root.

| Command | What it does |
|---|---|
| `npm run check` | Lint, typecheck, unit tests and build: what CI's Quality job runs |
| `npm run test:unit` | Unit tests |
| `npm run test:e2e` | Build, then E2E headless. Specs that need real input skip themselves |
| `npm run test:headful` | Build, then E2E with a visible window: what CI runs |
| `npm test` | Unit tests, then E2E headless |
| `npm run inspect` | Open a Zen with the script and sample tabs, for trying things by hand |
| `npm run report` | Open the last E2E report |

E2E runs the built `index.uc.js`, so when you call Playwright yourself, build first:

```sh
npm run build && cd tests && npx playwright test specs/tidy-run.spec.ts
npm run build && cd tests && npx playwright test -g "notifies success"
```

## Environment variables

| Variable | Purpose |
|---|---|
| `ZEN_BINARY` | Path to Zen. Defaults to `C:\Program Files\Zen Browser\zen.exe` |
| `ZEN_HEADLESS` | `1` runs headless; `npm run test:e2e` sets it |
| `GECKODRIVER_PATH` | A `geckodriver` to use instead of downloading one (0.37 or later) |
| `ZEN_TIDY_API_KEY` | A real OpenRouter key, for `npm run inspect` only |

No automated test reaches the network: the model is a stub of the window's `fetch`.

## Writing an E2E test

A spec receives `zen`, a running Zen that is reset before every test. Its parts are page
objects from `tests/src/pages/`:

```ts
test("…", async ({ zen }) => {
  await zen.tabs.open(4);
  const outcome = await zen.tidy({ groups: [{ name: "Work", tabs: [0, 1, 2, 3] }] });
  expect(outcome).toBe("Sorted 4 tabs into 1 groups.");
  expect(await zen.groups.labels()).toEqual(["Work"]);
});
```

`reset()` in `tests/src/zen-driver.ts` lists what is undone between tests. If a test changes
anything else, extend `reset()` rather than cleaning up in the spec.
