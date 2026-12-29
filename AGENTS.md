# AGENTS.md

A userChrome.js script that adds AI tab grouping to Zen Browser's sidebar.
TypeScript in `src/` is bundled into the one file users install, `index.uc.js`.

## Rules

1. **`docs/SPEC.md` is the source of truth for behaviour.** A behaviour change goes
   SPEC → tests → `src/`, in one change. Use the `spec-sync` skill for it.
2. **Never edit `index.uc.js`.** It is generated. The pre-commit hook rebuilds and stages
   it, and CI fails if it doesn't match `src/`.
3. **Run `npm run check` before you push.** It takes seconds and is what CI runs.

## Commands

| Command | What it does |
|---|---|
| `npm run check` | Lint, typecheck, unit tests, build |
| `npm run lint:fix` | Fix formatting and lint |
| `npm run test:unit` | Rules that need no browser (under a second) |
| `npm run test:e2e` | A real Zen, headless; needs `ZEN_BINARY` — see `docs/testing.md` |
| `npm run test:headful` | The same with a window; the only way to run the real-input specs |

## Where things live

`src/index.ts` wires the modules together and nothing imports it. Dependencies point down
this table; an import cycle is a lint error.

| Module | Owns |
|---|---|
| `tidy-run.ts` | One tidy run, from click to notification |
| `ui/control.ts` | The Tidy control: placement, busy state, following workspaces |
| `ui/editor.ts`, `ui/native-panel.ts` | Group badges: inline rename, Zen's own panel |
| `ui/settings.ts`, `ui/modal.ts`, `ui/make.ts` | The settings modal and its building blocks |
| `ui/styles.ts` | All CSS |
| `groups.ts` | Making the sidebar match a plan; removing empty groups |
| `tabs.ts` | Which tabs are eligible, and their snapshot |
| `plan.ts`, `kept-groups.ts`, `prompt.ts`, `palette.ts`, `tab-url.ts` | Pure rules, unit-tested |
| `openrouter.ts` | The model call, with every way it can fail |
| `prefs.ts`, `notify.ts`, `lifecycle.ts`, `dom.ts`, `env.ts`, `config.ts`, `logger.ts` | Foundations |

`types/zen-browser.d.ts` declares the parts of Zen that the script and the tests touch.
`tests/src/pages/` has one page object per concern; put new gestures and queries there.

## Traps

- **Pure modules stay pure.** Those five, `openrouter.ts` and what they import run in Node.
  Importing `env.ts` from one, at any depth, breaks the unit tests; `import type` is fine.
- **Clean up what outlives a call.** Users re-evaluate the script in a live window, so every
  listener, observer, timer and injected node needs an `onTeardown` (RELOAD-1). After an
  `await`, check `isCurrentLoad()` before touching the sidebar (RELOAD-2).
- **`gBrowser.tabs` lists the active workspace only.** Tabs seem to vanish when the user
  switches workspace during a run.
- **Don't call `gBrowser.removeTabGroup`.** It closes the native panel, whichever group it is
  open on. `groups.ts` has the safe way.
- **Functions passed to `chrome.exec` in the tests are serialised** and run inside Zen. They
  see only their parameters and browser globals.
- **Zen's internals change between releases.** Check behaviour against a real Zen, not from
  memory. Its sources are in the `omni.ja` files of the installation.

## Further reading

- `CONTEXT.md` — the project's vocabulary. Use these terms in code, tests and issues.
- `docs/adr/` — decisions that look odd without their reasons.
- `docs/testing.md` — both test tiers, and running Zen locally.
- `docs/agents/issue-tracker.md` — how issues are filed and triaged.
- `docs/agents/domain.md` — how skills use `CONTEXT.md` and the ADRs.
- `.agents/skills/` — workflows; `spec-sync` is this repo's own.
