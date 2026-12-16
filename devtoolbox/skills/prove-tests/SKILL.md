---
name: prove-tests
description: "Writing or reviewing FluidEQ tests; proving a refactor neutral."
---

# Proving a test proves something

Tests that pass on their first run prove nothing until each one has failed
once. And a null result needs a positive control beside it: the separation
packing bug passed a perfect-looking null test by returning zero for every
input.

## Break each rule on purpose

```bash
node <this skill's folder>/scripts/mutate.cjs spec.json
```

```json
{
  "module": "src/common/sceneVersionNote.ts",
  "test": "src/__tests__/unit_tests/common/sceneVersionNote.test.ts",
  "breaks": [
    {
      "name": "only a higher version is later",
      "from": "version > held",
      "to": "version >= held"
    }
  ]
}
```

It copies the module into a `_claude-scratch` folder beside the main checkout,
rewires the copy's relative imports, maps every import of the module to the copy in a
scratch Jest config, and runs the UNCHANGED copy first: if that control fails,
the redirect is wrong and it stops. Then one break at a time: CAUGHT (with the
failing test's name), SURVIVED, or NO-RUN. The real file is never written, so
nothing reloads in a running app. `repo` in the spec names another checkout.
Keep the spec out of the shell (a heredoc can collapse its backslashes, and the
break silently matches nothing).

Reading it:

- **NO-RUN** is not a catch: the break did not compile. Rewrite it so it still
  compiles (`x || !x`, keep every variable used).
- **SURVIVED** is either a missing case or a second guard: break both at once
  to tell which, then add the case.
- `mapAs` in the spec overrides the default redirect (by basename) when two
  modules share a name.
- **The control fails with "Cannot find module 'common/...'"**: a module that
  imports by the `common/` or `renderer/` alias is resolved from the copy's
  own folder, and a scratch folder outside the checkout has no `src` above
  it. Run with `FLUIDEQ_SCRATCH` set to a folder inside the worktree
  (`<worktree>/.claude/scratch`, git-ignored). Each control run outside it
  cost two minutes and proved nothing.

## Refactors: prove nothing changed

For a component split, render the untouched original beside the split in N
states with the same mocks, compare `document.body.innerHTML` per state with
React ids renamed by first appearance
(`/«r[0-9a-z]+»|:r[0-9a-z]+:|_r_[0-9a-z]+_/g`), and give every state a marker
only it shows, asserted on the ORIGINAL first. Then break two new pieces on
purpose and watch exactly their states fail. Do it in a scratch copy, never
main (a stray file there hot-reloads). Layout the same way in a browser: build
the page twice, hash each element's tag, class and box per viewport.

## A harness run is not a test of main

When a harness page answers an IPC call itself (a fake `window.electron`), the main-process code behind it has never run, however many
times the feature was driven on screen. Every new or changed IPC handler gets a
node test that calls the main function against a real temp folder, each write
followed by a read. Edit mode's Save once waited on its own folder queue forever
and only the owed real-folder test found it.

## Native

A native test is proved the same way: build only the test target in a scratch
build folder, break the rule, run under saferun (`engine-build`). Never a full
engine build for a mutation: the app offers it as an engine update.
