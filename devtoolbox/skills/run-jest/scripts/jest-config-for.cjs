#!/usr/bin/env node
// Writes a Jest config that runs a checkout's tests from outside it: a
// worktree with no install of its own, or a mutant copy (the prove-tests
// skill). It spreads the checkout's own jest.config.js and only changes what
// has to change:
//   - rootDir is the checkout;
//   - when the checkout has no node_modules, every <rootDir>/node_modules
//     path in moduleNameMapper points at --modules-from instead, and the
//     build check (check-build-exists.ts) is dropped when the checkout has no
//     release/app/dist (Jest otherwise refuses to start);
//   - ts-jest runs without type diagnostics only when asked (--no-diagnostics),
//     so a type-only change does not read as a failing test.
// A worktree under the main checkout's .claude\worktrees\ resolves packages by
// walking up to main's node_modules, which is why the rest just works.
//
//   node jest-config-for.cjs <checkout> <out.cjs> [--modules-from <checkout>] [--no-diagnostics]
//   then: node <modules-from>/node_modules/jest/bin/jest.js --config <out.cjs> --maxWorkers=1 --runTestsByPath <files>
'use strict';
const fs = require('fs');
const path = require('path');
const { mainCheckout } = require('../../../lib/places.cjs');

const writeJestConfig = ({
  repo,
  out,
  modulesFrom,
  diagnostics = true,
  mapper = {},
}) => {
  const root = path.resolve(repo);
  const modules = path.resolve(modulesFrom || mainCheckout());
  const ownModules = fs.existsSync(path.join(root, 'node_modules'));
  const hasBuild = fs.existsSync(path.join(root, 'release/app/dist/main'));
  const lines = [
    `const path = require('path');`,
    `const base = require(${JSON.stringify(path.join(root, 'jest.config.js'))});`,
    `const root = ${JSON.stringify(root.replace(/\\/g, '/'))};`,
    `const modules = ${JSON.stringify(modules.replace(/\\/g, '/'))};`,
    `const ownModules = ${ownModules};`,
    `const hasBuild = ${hasBuild};`,
    `const fix = (v) => (typeof v === 'string' && !ownModules ? v.replace('<rootDir>/node_modules/', modules + '/node_modules/') : v);`,
    `const mapper = {};`,
    `for (const [k, v] of Object.entries(${JSON.stringify(mapper)})) mapper[k] = v;`,
    `for (const [k, v] of Object.entries(base.moduleNameMapper || {})) if (!(k in mapper)) mapper[k] = fix(v);`,
    `const transform = { ...base.transform };`,
    `if (!${diagnostics}) for (const k of Object.keys(transform)) if (transform[k] === 'ts-jest') transform[k] = ['ts-jest', { diagnostics: false }];`,
    `module.exports = {`,
    `  ...base,`,
    `  rootDir: root,`,
    `  moduleNameMapper: mapper,`,
    `  transform,`,
    `  setupFiles: (base.setupFiles || []).filter((f) => hasBuild || !/check-build-exists/.test(f)),`,
    `};`,
    ``,
  ];
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(path.resolve(out), lines.join('\n'));
  return { root, modules, ownModules, hasBuild };
};

module.exports = { writeJestConfig };

if (require.main === module) {
  const args = process.argv.slice(2);
  const opt = (name, fallback) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : fallback;
  };
  const positional = args.filter(
    (a, i) => !a.startsWith('--') && args[i - 1] !== '--modules-from',
  );
  const [repo, out] = positional;
  if (!repo || !out) {
    console.error(
      'usage: node jest-config-for.cjs <checkout> <out.cjs> [--modules-from <checkout>] [--no-diagnostics]',
    );
    process.exit(2);
  }
  const info = writeJestConfig({
    repo,
    out,
    modulesFrom: opt('--modules-from'),
    diagnostics: !args.includes('--no-diagnostics'),
  });
  console.log(
    `wrote ${path.resolve(out)} (own node_modules: ${info.ownModules}, build present: ${info.hasBuild})`,
  );
  console.log(
    `run: node ${info.ownModules ? info.root : info.modules}/node_modules/jest/bin/jest.js --config ${path.resolve(out)} --maxWorkers=1 --runTestsByPath <test files>`,
  );
}
