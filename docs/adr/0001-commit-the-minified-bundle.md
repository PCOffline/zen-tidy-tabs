# Commit the minified bundle

Script loaders install `index.uc.js` straight from this repository, so the generated bundle
has to be in the tree. The pre-commit hook rebuilds it and CI rejects a stale one. It is
minified at the owner's choice: users who want to read what they install read `src/`, and a
diff of the bundle isn't meant to be reviewed.

## Consequences

Any two branches that touch `src/` conflict in `index.uc.js`. Resolve the conflict in `src/`,
then run `npm run build`; never merge the bundle by hand.
