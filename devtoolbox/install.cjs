#!/usr/bin/env node
// Turns these skills on as a Claude Code plugin in this checkout, or records
// that the user said no so that nobody asks again.
//
//   node devtoolbox/install.cjs        yes
//   node devtoolbox/install.cjs --no   no, and do not ask again
//
// Yes is two commands of Claude Code's own, `claude plugin marketplace add`
// and `claude plugin install --scope local`: the plugin is read straight from
// this folder, so a `git pull` updates it and nothing is downloaded. Only
// FluidEQ's folders load it. No is one line in `.claude/settings.local.json`,
// which git ignores. From a worktree both also apply to the main checkout,
// where the desktop app's worktree sessions read their settings.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { mainCheckout } = require('./lib/places.cjs');

const PLUGIN = 'fluideq-devtoolbox@fluideq';
const here = path.resolve(__dirname, '..');
const main = mainCheckout();
const checkouts = [...new Set([main, here])];

if (process.argv.includes('--no')) {
  for (const checkout of checkouts) {
    const file = path.join(checkout, '.claude', 'settings.local.json');
    const settings = fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file, 'utf8'))
      : {};
    settings.enabledPlugins = { ...settings.enabledPlugins, [PLUGIN]: false };
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(`${file}.tmp`, `${JSON.stringify(settings, null, 2)}\n`);
    fs.renameSync(`${file}.tmp`, file);
  }
  console.log(
    'Noted: the FluidEQ skills stay off here. `node devtoolbox/install.cjs` turns them on.',
  );
  process.exit(0);
}

// The main checkout outlives any worktree; a main that is behind has no plugin yet.
const source = fs.existsSync(
  path.join(main, '.claude-plugin', 'marketplace.json'),
)
  ? main
  : here;
const claude = (args, cwd) => {
  // A shell on Windows, where npm installs `claude` as a .cmd no program can start directly.
  const r =
    process.platform === 'win32'
      ? spawnSync(`claude ${args.map((a) => `"${a}"`).join(' ')}`, {
          cwd,
          encoding: 'utf8',
          shell: true,
        })
      : spawnSync('claude', args, { cwd, encoding: 'utf8' });
  return {
    ok: r.status === 0,
    said: `${r.stdout || ''}${r.stderr || ''}${r.error ? r.error.message : ''}`.trim(),
  };
};
const steps = [
  [['plugin', 'marketplace', 'add', source], source],
  ...checkouts.map((checkout) => [
    ['plugin', 'install', PLUGIN, '--scope', 'local'],
    checkout,
  ]),
];
for (const [args, cwd] of steps) {
  const { ok, said } = claude(args, cwd);
  if (!ok) {
    console.error(`claude ${args.join(' ')} failed:\n${said}\n`);
    console.error('In Claude Code the user can type the same thing:');
    console.error(`  /plugin marketplace add ${source}`);
    console.error(`  /plugin install ${PLUGIN}`);
    process.exit(1);
  }
}
console.log(
  'The FluidEQ skills are on. They load in the next session, or now with /reload-plugins.',
);
