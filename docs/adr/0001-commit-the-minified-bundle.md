# Commit the minified bundle

Script loaders install `index.uc.js` straight from this repository, so the generated bundle
has to be in the tree. The pre-commit hook rebuilds it and CI rejects a stale one. It is
minified, so read and review `src/`, never the bundle or its diff.

## Consequences

Any two branches that touch `src/` conflict in `index.uc.js`. Resolve the conflict in `src/`,
then run `npm run build`; never merge the bundle by hand.
