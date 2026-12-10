---
name: quick-checks
description: "Type-check, lint, styles, encoding, the commit hook: before committing."
---

# Quick checks

These take seconds and catch what would otherwise reach the window broken. Run
them as you go, unlike the full suite. Run them from the checkout that holds
your change; a worktree under `.claude/worktrees/` uses the main checkout's
installed tools by walking up. Below, `$MAIN` is the main checkout:

```bash
MAIN=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
```

## Type-check

```bash
node "$MAIN/node_modules/typescript/bin/tsc" --noEmit -p . --pretty false > tsc.log; echo "exit $?"
sed 's/(.*//' tsc.log | sort | uniq -c        # errors per file: yours vs another session's
```

Always `--pretty false` when filtering: the coloured output puts escape codes
between `error` and `TS1234`, a grep for `error TS` matches nothing, and a
failing check reads clean (an ES2022 `.at(-1)` passed three "clean" checks that
way; the lib is es2021). Read the exit code. Scripts have their own config:
`tsconfig.scripts.json` (`pnpm typecheck:scripts`), and the end-to-end one
`tsconfig.e2e.json`.

## ESLint, fast

```bash
node <this skill's folder>/scripts/eslint-fast.cjs <files...>
node <this skill's folder>/scripts/eslint-fast.cjs --fix <files...>   # fixes written by rename
```

Same rules, same verdicts, seconds instead of six minutes: the config's typed
program buys no rule (`--typed-rules <file>` rechecks that premise if the config
changes). It refuses a checkout without `.erb/dll`, because ESLint's import
resolver would run `pnpm postinstall` there. Never `pnpm exec eslint` in a
worktree or export: it reinstalls the folder first. The commit hook still runs
the full typed lint. House rules ESLint will raise: airbnb's
`no-restricted-syntax` bans `for...of`; a later `overrides` entry replaces a
rule's options, it never merges them.

## Styles and encoding

```bash
node "$MAIN/node_modules/ts-node/dist/bin.js" ./.erb/scripts/check-styles.ts     # pnpm typecheck:styles
node "$MAIN/node_modules/ts-node/dist/bin.js" ./.erb/scripts/check-encoding.ts   # pnpm typecheck:encoding
```

`check-styles.ts` rejects raw `font-weight` numbers (use the `$weight-*` scale)
among others; `check-encoding.ts` rejects a BOM and mojibake. In a checkout with
its own install the `pnpm` names work too; never run pnpm in a worktree or
export without one.

## The targeted guards worth running by name

One worker, by path (`run-jest`):

- `src/__tests__/unit_tests/main/mainLoadsWithoutAliases.test.ts` after any
  change to what `src/main` or `src/common` imports;
- `src/__tests__/unit_tests/common/i18nKeysInUse.test.ts` after adding or
  removing a string key (`strings`);
- `src/__tests__/unit_tests/renderer/whatsNewParts.test.ts` after touching
  What's New or the CHANGELOG (`whats-new`);
- `src/__tests__/unit_tests/common/helpCallouts.test.ts` after touching Help
  figures (`help`);
- `src/__tests__/unit_tests/renderer/lookStillsFresh.test.ts` after touching
  anything a standard look draws (`pictures`);
- `src/__tests__/unit_tests/common/rulesFile.test.ts` and `devtoolbox.test.ts`
  beside it after touching CLAUDE.md, `docs/rules/` or `devtoolbox/`.

## The commit hook

- lint-staged runs ESLint and prettier on the staged files, and
  `.erb/scripts/related-tests.cjs` runs the tests those files reach (1-2 minutes;
  skipped for `src/common/i18n` and for commits reaching more than 80 test
  files). A red test blocks the commit: fix it, never `--no-verify`.
- On Windows each chunk goes through cmd.exe's 8191-character limit: "The
  command line is too long" at about 116 files is the tool, not a lint failure.
  Split the commit into groups of at most ~2500 characters of paths.
- `git add` + `git commit` writes the WHOLE index of a checkout other sessions
  share: commit named paths there, or work in your own worktree.

## What none of these see

Size, colour, placement and taste (`look-at-ui`), anything heard, the native
build (a commit touching `native/` needs a native build of a clean export:
`engine-build`), and a file missing from a clean checkout (export the commit
into a folder that did not exist a moment ago and type-check there).
