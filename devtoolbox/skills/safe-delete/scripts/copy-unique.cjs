#!/usr/bin/env node
// Lists every file in a copy (export folder, clone, worktree, backup) that the
// repository does not already hold byte for byte, so nothing unsaved is lost
// when the copy is deleted.
//
//   node copy-unique.cjs <copy> [--repo <repository>] [--rev <revision>] [--against-dir <folder>]
//
// --against-dir also accepts a file the revision lacks when the same path in
// that folder holds the same bytes: a worktree the desktop app made carries a
// copy of the main checkout's ignored .claude folder, and naming the main
// checkout there proves that copy is only a copy.
//
// Defaults: --repo the main checkout, --rev HEAD. Exit 0 when the copy
// holds nothing unique, 1 when it does (each file listed), 2 on bad usage.
// Generated and installed folders are skipped (node_modules, .git, .erb/dll,
// release/app/dist, release/build, native/.build, .pnpm-store, dist) and a
// link is never followed. A file counts as held when its git blob hash equals
// the revision's, raw or with CRLF turned into LF.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { mainCheckout } = require('../../../lib/places.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const VALUED = ['--repo', '--rev', '--against-dir'];
const copy = args.find(
  (a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1]),
);
if (!copy) {
  console.error(
    'usage: node copy-unique.cjs <copy> [--repo <repository>] [--rev <revision>] [--against-dir <folder>]',
  );
  process.exit(2);
}
const repo = path.resolve(opt('--repo') || mainCheckout());
const rev = opt('--rev', 'HEAD');
const againstDir = opt('--against-dir', null);
const root = path.resolve(copy);

const sameAsAgainst = (relPath, data) => {
  if (!againstDir) return false;
  const other = path.join(againstDir, relPath);
  try {
    const st = fs.lstatSync(other);
    return (
      st.isFile() &&
      st.size === data.length &&
      fs.readFileSync(other).equals(data)
    );
  } catch {
    return false;
  }
};

const SKIP = new Set(['node_modules', '.git', '.pnpm-store', 'dist']);
const SKIP_PATHS = [
  '.erb/dll',
  'release/app/dist',
  'release/build',
  'native/.build',
];

const tree = new Map();
const listing = execFileSync('git', ['-C', repo, 'ls-tree', '-r', '-z', rev], {
  encoding: 'utf8',
  maxBuffer: 1 << 30,
});
for (const entry of listing.split('\0')) {
  if (!entry) continue;
  const tab = entry.indexOf('\t');
  const [, type, sha] = entry.slice(0, tab).split(' ');
  if (type === 'blob') tree.set(entry.slice(tab + 1), sha);
}

const blobSha = (buffer) =>
  crypto
    .createHash('sha1')
    .update(`blob ${buffer.length}\0`)
    .update(buffer)
    .digest('hex');

const unique = [];
let held = 0;
const visit = (dir, rel) => {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const relPath = rel ? `${rel}/${name}` : name;
    const st = fs.lstatSync(full);
    // A worktree's .git is a one-line file naming the repository's git folder.
    if (st.isSymbolicLink() || name === '.git') continue;
    if (st.isDirectory()) {
      if (SKIP.has(name) || SKIP_PATHS.includes(relPath)) continue;
      visit(full, relPath);
      continue;
    }
    const want = tree.get(relPath);
    const data = fs.readFileSync(full);
    if (!want) {
      if (sameAsAgainst(relPath, data)) held += 1;
      else unique.push(`not in ${rev}: ${relPath}`);
      continue;
    }
    if (blobSha(data) === want) {
      held += 1;
      continue;
    }
    const lf = Buffer.from(
      data.toString('binary').replace(/\r\n/g, '\n'),
      'binary',
    );
    if (blobSha(lf) === want) held += 1;
    else unique.push(`differs from ${rev}: ${relPath}`);
  }
};
visit(root, '');
console.log(
  `${root}: ${held} files already in ${repo} at ${rev}, ${unique.length} not`,
);
unique.slice(0, 40).forEach((u) => console.log(`  ${u}`));
if (unique.length > 40) console.log(`  ... ${unique.length - 40} more`);
process.exit(unique.length ? 1 : 0);
