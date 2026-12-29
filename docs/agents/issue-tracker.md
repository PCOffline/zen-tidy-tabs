# Issue tracker: GitHub

Issues and PRDs for this repo live as GitHub issues on `PCOffline/zen-tidy-tabs`. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view <number> --json title,body,labels,comments --jq '{title, body, labels: [.labels[].name], comments: [.comments[].body]}'` for structured fields (use `--json … --jq` to filter comments and fetch labels). Plain `gh issue view <number> --comments` prints human-readable text but can't be `jq`-filtered.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --comment "..."`

Infer the repo from `git remote -v` — `gh` does this automatically when run inside a clone.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Run `gh issue view <number> --comments`.

## Triage labels

The `triage` skill gives every issue one category label and one state label:

- **Category**: `bug`, `enhancement` or `documentation`.
- **State**: `needs-triage` (not yet assessed), `needs-info` (waiting for the reporter),
  `ready-for-agent` (specified well enough to build unattended), `ready-for-human` (needs a
  person's judgement), `wontfix`.

An issue that asks for a product decision matches an `OQ-*` entry in `docs/SPEC.md`. Close
both together.

## Pull requests

Base pull requests on `main`. If work has to be stacked, merge from the bottom up: a squash
merge below leaves the branches above holding the unsquashed commits.
