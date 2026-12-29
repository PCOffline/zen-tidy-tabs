# Test rules in Node and the sidebar in a real Zen

The script's rules (parsing a plan, building the prompt, handling the API's failures) are
unit-tested in Node, and everything that touches the sidebar is tested in a real Zen.
There is no simulated browser in between: a fake `gBrowser` would encode our beliefs about
Zen's internals, and those beliefs are where the bugs have been.

## Consequences

The rules must stay in modules that don't touch the browser. Node runs the TypeScript as it
is, by stripping types, so imports name real `.ts` files and syntax that needs compiling
(enums, parameter properties) is off.
