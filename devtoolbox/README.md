# fluideq-devtoolbox

How every recurring job on FluidEQ is done, for anybody who works on it with
Claude Code. Each skill loads only when its job comes up, so a session starts
with the always-on rules and a few words per skill, and still knows exactly how
to do the thing when it gets there.

## Turning it on

The first time you work here with Claude Code it asks whether to install these
skills. By hand, from the checkout:

```
node devtoolbox/install.cjs
```

The plugin is read from this folder: a `git pull` updates it, only FluidEQ's
folders load it, and `node devtoolbox/install.cjs --no` turns it off. It runs
one small script of this folder (`hooks/devtoolbox.cjs`) when you send a message
and when Claude reads, edits or runs something; that script only looks at what
it is handed, and sends nothing anywhere.

Any other assistant can read `skills/<name>/SKILL.md` directly.

## Skills

| Group | Skills |
|---|---|
| Working without breaking anything | `worktree`, `safe-delete`, `heavy-jobs`, `platform-branch` |
| Editing and checking | `edit-live`, `quick-checks`, `run-jest`, `prove-tests`, `wait-on-events` |
| Looking at and designing UI | `look-at-ui`, `house-style` |
| Maps of the app | `app-map`, `strings`, `engine-build`, `engine-windows`, `dsp-rack`, `eq-graph`, `room`, `scenes-studio`, `audio-trouble` |
| Pictures and docs | `pictures`, `help`, `whats-new` |
| Building | `installer` |
| Keeping all this true | `update-devtoolbox` |

The project's rules are not here: they are in `CLAUDE.md` (what every turn
needs) and `docs/rules/` (one file per area). The skills are procedures, and
point at those.

## The doorman

Nobody has to remember to load a skill. `hooks/devtoolbox.cjs` sees what you
type, the files a session opens or edits and the commands it runs, and names the
skill that goes with them; `hooks/routes.cjs` is the whole table. It costs
almost nothing:

- silent unless something matches; then one line, once per skill per session,
  never for a skill already loaded;
- a command marked `hold` (tests, native builds, installers, pictures, new
  worktrees) is turned back once until its skill is loaded, and always passes
  the second time;
- a timer in the app's own code is turned back once, naming `wait-on-events`;
- anything that goes wrong inside it lets the call through.

`node --test devtoolbox/hooks/devtoolbox.test.cjs` runs its tests; the project's
suite runs them too.

## The guard

`hooks/guard.cjs`, asked first about every shell command, refuses the few that
have already destroyed work here: `git worktree remove`, recursive deletes of
worktrees and pnpm stores, robocopy `/MIR` and `/PURGE`, and skipping the commit
hook. Quoted text and heredoc bodies are ignored, and a guard that fails lets
the command run.

## Keeping it true

A new area, a new way of working, a trap worth remembering: Claude proposes
recording it, says what, why and what for, and writes it only if you say yes
(`skills/update-devtoolbox/SKILL.md`).
