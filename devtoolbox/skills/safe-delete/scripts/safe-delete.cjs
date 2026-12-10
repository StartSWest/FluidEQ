#!/usr/bin/env node
// Deletes a folder without ever following a link out of it.
//
//   node safe-delete.cjs <folder> --dry          list links (and where they point) and counts
//   node safe-delete.cjs <folder> --links-only   remove every link inside, touch nothing else
//   node safe-delete.cjs <folder>                remove the links, walk again, then delete
//
// Why: a pnpm store keeps links to every project that used it and a worktree's
// node_modules is full of junctions; any recursive delete that follows one
// deletes what is behind it. On 2026-09-25 a robocopy /MIR purge (with /XJ!)
// went through a store link and emptied the main FluidEQ checkout's top level,
// its .claude folder and most of its node_modules.
//
// How: walk with lstat only and never descend into a link (Node reports a
// junction as a symbolic link; a directory whose readlink answers is treated
// as one too). Each link is removed as the link itself: rmdir first, which on
// a junction removes only the reparse point and on a real non-empty folder
// fails rather than deleting anything, then unlink for a file link. A hard
// link is only a name, so unlinking it leaves every other name alone. The tree
// is walked again and the delete refuses if a single link is left; then files
// go, then folders deepest first.
//
// Only accepted: a folder directly under some repository's .claude\worktrees\,
// or a folder inside the scratch folder (lib/places.cjs; never the scratch
// folder itself). A pnpm store, a drive root or a path that is itself a link is
// always refused.
'use strict';
const fs = require('fs');
const path = require('path');
const { scratch } = require('../../../lib/places.cjs');

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const linksOnly = args.includes('--links-only');
const target = args.find((a) => !a.startsWith('--'));
if (!target) {
  console.error('usage: node safe-delete.cjs <folder> [--dry | --links-only]');
  process.exit(2);
}
const root = path.resolve(target);
const lower = root.toLowerCase();
const scratchFolder = scratch();
const SCRATCH = scratchFolder.toLowerCase();

const refuse = (why) => {
  console.error(`refused: ${root} ${why}`);
  process.exit(1);
};
if (!fs.existsSync(root)) refuse('does not exist');
if (path.parse(root).root.toLowerCase() === lower) refuse('is a drive root');
if (/pnpm-store/i.test(root))
  refuse('is (or is inside) a pnpm store, which other projects share');
if (fs.lstatSync(root).isSymbolicLink())
  refuse('is itself a link; remove the link with rmdir, never its target');
const underWorktrees =
  path.basename(path.dirname(root)).toLowerCase() === 'worktrees' &&
  path.basename(path.dirname(path.dirname(root))).toLowerCase() === '.claude';
const underScratch = lower.startsWith(`${SCRATCH}${path.sep}`);
if (!underWorktrees && !underScratch) {
  refuse(
    `is neither a folder directly under .claude/worktrees/ nor inside ${scratchFolder}`,
  );
}

const isLink = (p, st) => {
  if (st.isSymbolicLink()) return true;
  if (!st.isDirectory()) return false;
  try {
    fs.readlinkSync(p);
    return true;
  } catch {
    return false;
  }
};

const walk = () => {
  const links = [];
  const files = [];
  const dirs = [];
  const visit = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const p = path.join(dir, name);
      const st = fs.lstatSync(p);
      if (isLink(p, st)) links.push(p);
      else if (st.isDirectory()) {
        dirs.push(p);
        visit(p);
      } else files.push(p);
    }
  };
  visit(root);
  return { links, files, dirs };
};

const pointsOutside = (link) => {
  try {
    const to = path
      .resolve(path.dirname(link), fs.readlinkSync(link))
      .toLowerCase();
    return !(to === lower || to.startsWith(`${lower}${path.sep}`));
  } catch {
    return true;
  }
};

const first = walk();
const outside = first.links.filter(pointsOutside);
console.log(
  `${root}: ${first.files.length} files, ${first.dirs.length} folders, ${first.links.length} links (${outside.length} pointing outside it)`,
);
for (const link of outside.slice(0, 15)) {
  let to = '?';
  try {
    to = fs.readlinkSync(link);
  } catch {
    // An unreadable link is still removed as a link below.
  }
  console.log(`  OUTSIDE ${link} -> ${to}`);
}
if (outside.length > 15)
  console.log(`  ... ${outside.length - 15} more pointing outside`);
if (dry) process.exit(0);

for (const link of first.links) {
  try {
    fs.rmdirSync(link);
  } catch {
    fs.unlinkSync(link);
  }
}
const second = walk();
if (second.links.length > 0) {
  console.error(
    `refused: ${second.links.length} links still inside after removing them; nothing else was deleted`,
  );
  second.links.slice(0, 10).forEach((l) => console.error(`  ${l}`));
  process.exit(1);
}
console.log(`removed ${first.links.length} links`);
if (linksOnly) process.exit(0);

for (const file of second.files) {
  try {
    fs.unlinkSync(file);
  } catch (error) {
    if (error.code !== 'EPERM' && error.code !== 'EACCES') throw error;
    fs.chmodSync(file, 0o666);
    fs.unlinkSync(file);
  }
}
second.dirs.sort((a, b) => b.length - a.length).forEach((d) => fs.rmdirSync(d));
fs.rmdirSync(root);
console.log(
  `deleted ${root}: ${second.files.length} files, ${second.dirs.length} folders`,
);
