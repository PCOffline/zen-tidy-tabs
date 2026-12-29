---
name: spec-sync
description: Keep SPEC.md, the tests, and the code in lockstep for Zen Tidy Tabs. Use whenever you add, change, or remove any user-visible behaviour, edit SPEC.md, edit anything under tests/specs or tests/unit, or change src/ in a way that affects what the product does. Enforces SPEC.md as the single source of truth.
---

# Spec Sync

`SPEC.md` at `docs/` is the **single source of truth** for Zen Tidy Tabs'
behaviour. The tests, under `tests/unit/` and `tests/specs/`, exist only to verify clauses in
`SPEC.md`.
This skill keeps the three in lockstep.

The invariant: **every behaviour is in SPEC.md ⇔ a test asserts it ⇔ the code does it.**
Nothing drifts out of that triangle silently.

## The golden rule

Changes always flow in this order, in a **single change/PR**:

```
docs/SPEC.md  →  tests/  →  src/
```

1. **SPEC first.** A behaviour does not exist until it has a clause (with a stable ID)
   in `SPEC.md`.
2. **Tests second.** Each new or changed clause gets a test that verifies it: a unit test
   (`tests/unit/`) if it needs no browser, otherwise a spec (`tests/specs/`). Run it and see
   it fail.
3. **Code last.** Change `src/` until the tests pass. `index.uc.js` is generated; never edit
   it.

Never change code behaviour without first updating `SPEC.md`. Never add a test asserting
something `SPEC.md` does not state. Never edit `SPEC.md` without updating the tests in the
same change.

## When this skill applies

Use it whenever you are about to:

- add / change / remove any user-visible behaviour;
- edit `SPEC.md`;
- edit anything under `tests/unit/` or `tests/specs/`;
- edit `src/` in a way that changes what the product does (pure refactors with no
  behaviour change don't require a SPEC edit, but must keep all clause IDs passing).

## Clause IDs

Every clause in `SPEC.md` has a stable, prefixed ID: `CONTROL-*`, `TIDY-*`, `BADGE-*`,
`PANEL-*`, `SETTINGS-*`, `PREFS-*`, `LABEL-*`, `LIFECYCLE-*`, `RELOAD-*`.

- IDs are **append-only**: never renumber or reuse a retired ID. Removing a behaviour
  removes the clause; its ID is retired, not recycled.
- Each clause has a `Verified by:` line pointing at the test(s), or `Unverified.` if no
  automated test covers it yet. `Unverified` is a tracked gap, never an excuse to drop the
  clause.
- `Verified by:` names tests as `` `file › title` ``, or `` `› title` `` for another test in the
  same file. `tests/unit/spec-links.test.ts` fails if a named test doesn't exist.
- A spec carries its clause ID(s) in a comment above the test. Unit tests are traced from
  `Verified by:` alone.

## Procedures

### A. Introducing or changing a behaviour

1. Write or edit the clause in `SPEC.md`. Give a new clause the next free ID in its
   section. Use the vocabulary in `CONTEXT.md`.
2. If the change contradicts something already shipped, add or update an **Open question**
   (`OQ-*`) entry rather than silently asserting the new behaviour as fact — then resolve
   it with the user before changing code.
3. Add/adjust the test and set the clause's `Verified by:` line to point at it.
4. Change `src/` to satisfy the test.
5. Run the verification steps below.

### B. Editing SPEC.md

For every clause you touch, immediately update its `Verified by:` test, or — if you are
deliberately leaving it `Unverified` — say so explicitly to the user and flag it as a gap.
Re-run the bidirectional audit (below) before finishing.

### C. Editing a test

A test must trace to a clause ID. If you find yourself asserting behaviour with no clause,
**stop**: either the behaviour belongs in `SPEC.md` (add the clause first) or the assertion
doesn't belong in the suite.

### D. Refactoring code with no behaviour change

`SPEC.md` need not change, but all clause IDs must still pass and selectors/IDs the tests
rely on (`tests/src/selectors.ts`) must stay valid. If a refactor forces a selector rename,
update `selectors.ts` too.

## Verification (run before finishing)

From the repository root:

```sh
npm run check       # lint, typecheck, unit tests, build — seconds
npm run test:e2e    # a real Zen, headless (docs/testing.md)
```

Some `group-badge` specs need real input and skip themselves headless; run
`npm run test:headful` if you touched badges. If you can't run a real Zen, say so explicitly,
and at minimum run `npm run check` and the audit below.

## Bidirectional audit (do this every time)

1. **SPEC → tests.** For each clause in `SPEC.md`, confirm its `Verified by:` test exists
   and actually asserts that behaviour (or it is honestly marked `Unverified`).
2. **tests → SPEC.** For each test, confirm that it maps to a clause ID. A
   test with no clause is a red flag — resolve it.
3. **SPEC → code.** Spot-check that `src/` actually implements each changed clause.
4. Report any clause that is `Unverified`, any test with no clause, and any open `OQ-*`.

## Done checklist

- [ ] Every changed behaviour has a clause in `SPEC.md` with a stable ID
- [ ] Every changed/added clause has a `Verified by:` test (or an explicit `Unverified` gap)
- [ ] Every test traces to a clause ID
- [ ] `src/` matches the clauses it claims to implement
- [ ] `npm run check` and (if possible) `npm run test:e2e` pass
- [ ] No clause contradicts another; new contradictions are filed as `OQ-*` and raised
      with the user
- [ ] `README.md` and other docs don't contradict `SPEC.md` (or the mismatch is filed as
      an `OQ-*`)
