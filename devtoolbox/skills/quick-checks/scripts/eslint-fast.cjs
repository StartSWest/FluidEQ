#!/usr/bin/env node
// FluidEQ's ESLint with the same verdicts in seconds instead of minutes.
// The real config builds the whole typed program (parserOptions.project +
// createDefaultProgram): 372 s for eight files on 2026-11-28, yet the
// effective config turns on no rule that needs type information. Dropping the
// program changes no verdict. Also never goes through `pnpm exec`, which
// reinstalls a worktree's or an export's node_modules first.
//
//   node eslint-fast.cjs [--repo <checkout>] [--modules-from <checkout>] [--fix] <files...>
//
// --repo          whose .eslintrc.js applies (default: current folder)
// --modules-from  where eslint is installed when --repo has none (default: the main checkout)
// --fix           apply fixes, each written beside the file and renamed over it
//                 (an in-place write is what the running dev app can catch half-done)
// Recheck the "no typed rule" premise if the config ever adds one:
// `node eslint-fast.cjs --typed-rules <file>` lists any rule that needs types.
'use strict';
const fs = require('fs');
const path = require('path');
const { mainCheckout } = require('../../../lib/places.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const VALUED = ['--repo', '--modules-from'];
const files = args.filter(
  (a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1]),
);
const repo = path.resolve(opt('--repo', process.cwd()));
const fix = args.includes('--fix');
const typedRules = args.includes('--typed-rules');
const fromDir = fs.existsSync(path.join(repo, 'node_modules/eslint'))
  ? repo
  : path.resolve(opt('--modules-from') || mainCheckout());
if (!files.length) {
  console.error(
    'usage: node eslint-fast.cjs [--repo <checkout>] [--fix] <files...>',
  );
  process.exit(2);
}
// The import resolver loads the renderer's dev webpack config, which runs
// `pnpm postinstall` when .erb/dll is missing; pnpm in a folder without its
// own install has purged and relinked main's packages before (2026-09-10).
if (
  !fs.existsSync(path.join(repo, '.erb/dll')) &&
  fs.existsSync(path.join(repo, '.erb'))
) {
  console.error(
    `refused: ${repo} has no .erb/dll; copy the main checkout's .erb/dll into it first (the worktree skill says how)`,
  );
  process.exit(2);
}
process.env.NODE_ENV = process.env.NODE_ENV || 'development';
const { ESLint } = require(path.join(fromDir, 'node_modules/eslint'));

(async () => {
  const eslint = new ESLint({
    cwd: repo,
    resolvePluginsRelativeTo: fromDir,
    overrideConfig: {
      parserOptions: { project: null, createDefaultProgram: false },
    },
    fix,
  });
  const targets = files.map((f) => path.resolve(repo, f));
  if (typedRules) {
    const config = await eslint.calculateConfigForFile(targets[0]);
    const on = Object.entries(config.rules || {})
      .filter(([name, setting]) => {
        const level = Array.isArray(setting) ? setting[0] : setting;
        return (
          level !== 'off' &&
          level !== 0 &&
          name.startsWith('@typescript-eslint/')
        );
      })
      .map(([name]) => name);
    console.log(
      on.length
        ? `rules that may need types: ${on.join(', ')}`
        : 'no @typescript-eslint rule is on',
    );
    return;
  }
  const results = await eslint.lintFiles(targets);
  if (fix) {
    for (const r of results) {
      if (typeof r.output === 'string') {
        const temp = `${r.filePath}.${process.pid}.eslint.tmp`;
        fs.writeFileSync(temp, r.output);
        fs.renameSync(temp, r.filePath);
        console.log(`fixed ${path.relative(repo, r.filePath)}`);
      }
    }
  }
  const formatter = await eslint.loadFormatter('stylish');
  const text = formatter.format(results);
  if (text) console.log(text);
  const errors = results.reduce((n, r) => n + r.errorCount, 0);
  const warnings = results.reduce((n, r) => n + r.warningCount, 0);
  console.log(
    `${results.length} files: ${errors} errors, ${warnings} warnings`,
  );
  process.exitCode = errors ? 1 : 0;
})().catch((error) => {
  console.error(error);
  process.exitCode = 2;
});
