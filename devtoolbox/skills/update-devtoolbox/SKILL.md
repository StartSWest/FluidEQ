---
name: update-devtoolbox
description: "Recording a new area, way of working, rule or trap in docs/rules or these skills."
---

# Keeping the rules and skills true

A skill is worth its tokens only while it is right. Whoever finds it wrong, or
learns something it should have said, proposes the change. The user decides.

## Is it worth proposing?

Yes, when the next session would otherwise have to find it out again:

- a new feature, page, native part or folder that will be worked on again;
- a new way to build, test, look, land or release, or an old one that changed;
- a trap that cost real time, or a fix whose cause nobody would guess;
- a rule the user states ("from now on", "always", "never again");
- a skill or rule that was wrong, missing a step, or sent you the long way;
- a job done by hand for the second time that a script could do.

No: a one-off fix, a preference for this task only, anything the code or git
history already says. When in doubt, no.

## Ask first, always

Never edit `docs/rules/` or `devtoolbox/` on your own idea. At the
END of the job, never in the middle of it, ask one question in the user's
language and in terms of the app, covering everything worth keeping:

- **what** you would record, in one sentence;
- **why**: what happened that shows it is missing;
- **what for**: what the next session saves, or stops breaking.

> The new Playlists page is not in the skills yet. Shall I add it? Finding where
> it lives took most of this job's reading; with it written down, the next
> change there starts straight away.

A no is final: do not ask that one again. No answer is not a yes.

## Where it goes, after a yes

| It is | It goes in |
|---|---|
| how somebody works with their assistant, or needed by every turn | their own `CLAUDE.local.md`, which git ignores: never this repository |
| a rule or a lesson about one area | `docs/rules/<area>` (a new file also gets its row in `docs/rules/README.md`) |
| how to do a recurring job | that job's skill here, or a new one |
| where a feature lives | `app-map`'s feature table |
| about one person's machine, accounts, plans or money, or a past fault that would alarm users | nowhere in this repository: it is public |

It goes in the same commit as the code that taught it.

## Writing it

- Say the rule, then the failure that earned it, in a line each. A rule without
  its reason gets "simplified" away.
- Say what must be true and what goes wrong, never which of the assistant's own
  tools to use: those get renamed and replaced, and it knows best which one fits
  (`devtoolbox.test.ts` looks for their names). The project's own scripts and
  commands are what to name.
- Replace what it corrects; never leave the old line beside the new one. Delete
  what stopped being true.
- A skill's text stays near 1,000 tokens: steps and commands that can be pasted,
  details in `references/`. No path, name or id of one computer
  (`devtoolbox.test.ts` looks for them).
- Its description is one line under 110 characters, quoted: every session of
  everybody pays for it.

## A new skill

1. `skills/<name>/SKILL.md` with `name` and `description`.
2. `hooks/routes.cjs`: its half-line in `what`, and at least one moment that
   names it (a file, a command, a prompt, a tool). Hold a command (`hold: true`)
   only when running it unprepared does harm.
3. A row for it in `hooks/devtoolbox.test.cjs`, with a command or prompt close
   to it that must stay silent.
4. Raise `version` in `.claude-plugin/plugin.json`.
5. `node --test devtoolbox/hooks/*.test.cjs` (the folder alone is run as one
   file by Node 24 and fails) and the two guards by path (`run-jest`):
   `src/__tests__/unit_tests/common/devtoolbox.test.ts` and `rulesFile.test.ts`.

Then try it: a fresh session, the words a user would use, and see whether the
skill loads by itself.
