// The guard: refuses, before they run, shell commands that have already broken
// things in this project. devtoolbox.cjs, the plugin's one hook, asks it about
// every Bash and PowerShell command.
//
// What it refuses, and nothing else:
//   1. git worktree remove                        (followed links, emptied a checkout)
//   2. recursive deletes of a worktree or of a pnpm store; robocopy /MIR, /PURGE
//   3. skipping the commit hook (--no-verify, git commit -n)
//
// Quoted text and heredoc bodies are ignored when looking for the command
// itself, so a commit message that mentions one of these is not refused.
// If anything here fails, the command is allowed: a broken guard must never
// stop all work.
'use strict';

// Drops heredoc bodies and PowerShell here-strings (text, not commands).
const withoutBodies = (command) =>
  command
    .replace(
      /<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2\s*(\n|$)/g,
      ' <<HEREDOC\n',
    )
    .replace(/@'[\s\S]*?'@|@"[\s\S]*?"@/g, ' @HERE@ ');
// Splits on && || ; | and new lines, but never inside quotes.
const segmentsOf = (text) => {
  const out = [];
  let current = '';
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      current += c;
      if (c === '\\' && quote === '"' && i + 1 < text.length) {
        current += text[i + 1];
        i += 1;
      } else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      current += c;
      continue;
    }
    const two = text.slice(i, i + 2);
    if (two === '&&' || two === '||') {
      out.push(current);
      current = '';
      i += 1;
      continue;
    }
    if (c === ';' || c === '|' || c === '\n') {
      out.push(current);
      current = '';
      continue;
    }
    current += c;
  }
  out.push(current);
  return out.map((s) => s.trim()).filter(Boolean);
};
// The command words with quoted text emptied: a commit message that names a
// command is not that command.
const skeletonOf = (segment) =>
  segment.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, '""');

// A git call in a segment: its global options (-C <path>, -c k=v, --x=y), its
// subcommand and the rest. Only the subcommand position counts, so
// `git branch stash-notes` is not a stash and `git log --grep=push` not a push.
const gitCall = (segment) => {
  const m =
    /(?:^|\s|\(|`|&)git(?:\.exe)?((?:\s+(?:-C\s+(?:"[^"]*"|'[^']*'|\S+)|-c\s+\S+|--[\w-]+(?:=\S+)?))*)\s+([a-z][\w-]*)(.*)$/i.exec(
      segment,
    );
  return m
    ? { opts: m[1] || '', sub: m[2].toLowerCase(), rest: m[3] || '' }
    : null;
};

// Deletes a whole tree: a short flag holding r (-r, -rf, -Rf), PowerShell's
// -Recurse, --recursive, cmd's /s, and the same through .NET or Node.
const deletesTree = (seg, original) =>
  /(^|\s|\(|`)(rm|ri|del|erase|rd|rmdir|remove-item)\b[^\n]*\s(-(?=[a-z]{1,4}(\s|$))[a-z]*r|-recurse\b|--recursive\b|\/s\b)/i.test(
    seg,
  ) ||
  /\[(system\.)?io\.directory\]::delete\s*\([^)]*\$?true/i.test(original) ||
  /\b(rmsync|rmdirsync|rm|rmdir)\s*\([^)]*recursive\s*:\s*true/i.test(original);

const rules = [
  {
    id: 'worktree-remove',
    test: (seg) => {
      const g = gitCall(seg);
      return Boolean(g && g.sub === 'worktree' && /^\s+remove\b/i.test(g.rest));
    },
    why: 'git worktree remove is refused here: it fails half-way on long paths, and a delete that followed a link once emptied the main checkout. Use the safe-delete skill (safe-delete.cjs --dry, then without it), then `git worktree prune`.',
  },
  {
    id: 'recursive-delete',
    test: (seg, original, cwd) =>
      deletesTree(seg, original) &&
      (/worktrees[\\/]|pnpm-store/i.test(original) ||
        (/node_modules/i.test(original) &&
          /[\\/]worktrees[\\/]/i.test(cwd || ''))),
    why: "A recursive delete of a worktree, its node_modules or a pnpm store is refused here: such folders hold junctions, and a delete that follows one deletes what is behind it (on 2026-09-25 it emptied the main checkout). Use the safe-delete skill's safe-delete.cjs (it removes each link as a link, then deletes).",
  },
  {
    id: 'robocopy-purge',
    test: (seg) => /\brobocopy\b[^\n]*\/(mir|purge)\b/i.test(seg),
    why: 'robocopy /MIR and /PURGE are refused here: the purge follows directory links whatever /XJ says, and it went through a pnpm store link into the main checkout. Use the safe-delete skill.',
  },
  {
    id: 'skip-hook',
    test: (seg) => {
      const g = gitCall(seg);
      if (
        !g ||
        !['commit', 'push', 'merge', 'rebase', 'cherry-pick', 'am'].includes(
          g.sub,
        )
      )
        return false;
      return (
        /(\s|^)--no-verify\b/i.test(g.rest) ||
        (g.sub === 'commit' && /(\s|^)-n(\s|$)/.test(g.rest))
      );
    },
    why: 'Skipping the commit hook is refused: a red hook is fixed, never bypassed. A worktree without an install hands over a patch instead (worktree skill).',
  },
];

const decide = (list, command, cwd) => {
  for (const original of segmentsOf(withoutBodies(String(command || '')))) {
    const seg = skeletonOf(original);
    for (const rule of list) {
      if (rule.test(seg, original, cwd)) return rule;
    }
  }
  return null;
};

module.exports = {
  rules,
  decide,
  segmentsOf,
  skeletonOf,
  withoutBodies,
  gitCall,
  deletesTree,
};
