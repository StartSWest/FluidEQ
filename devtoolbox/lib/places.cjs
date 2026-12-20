// The two folders the scripts need, found rather than written down, so they
// work on any computer:
//   mainCheckout()  the repository's main checkout, also from a worktree of it
//   scratch()       where copies and throwaway builds go: FLUIDEQ_SCRATCH, or
//                   `_claude-scratch` beside the main checkout (same drive, so
//                   an install there hard-links; outside the repository, so
//                   nothing that watches or searches it sees them)
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const mainOf = (folder) => {
  try {
    const listed = execFileSync(
      'git',
      ['-C', folder, 'worktree', 'list', '--porcelain'],
      {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    );
    const first = /^worktree (.+)$/m.exec(listed);
    return first && fs.existsSync(path.join(first[1], 'src/common/channels.ts'))
      ? path.resolve(first[1])
      : null;
  } catch {
    return null;
  }
};

const mainCheckout = () => {
  const found = mainOf(process.cwd()) || mainOf(__dirname);
  if (!found)
    throw new Error('no FluidEQ checkout found: run this from inside one');
  return found;
};
const scratch = () =>
  path.resolve(
    process.env.FLUIDEQ_SCRATCH ||
      path.join(path.dirname(mainCheckout()), '_claude-scratch'),
  );

module.exports = { mainCheckout, scratch };
