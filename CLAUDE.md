# Working on FluidEQ

This file is read whole by every session, so it holds only what every turn
needs. The rules of one area live in `docs/rules/` (the table at the end), and
how to do each recurring job in `devtoolbox/skills/`.

## The devtoolbox: use it, offer it, keep it true

`devtoolbox/` holds one skill per recurring job (tests, native builds, worktrees,
installers, looking at UI, where every feature lives...). As a Claude Code
plugin they load by themselves when the job comes up: load the one that is
named before starting, not after it goes wrong.

- **Installed?** It is when the session opened with "fluideq-devtoolbox is
  installed", or any skill of yours is named `fluideq-devtoolbox:...`. Then say
  nothing about installing it.
- **Not installed? Ask, once.** Unless `.claude/settings.local.json` says
  `"fluideq-devtoolbox@fluideq": false` (a no from before), end your first
  answer by asking whether to install it: FluidEQ's own skills, so you work
  faster and spend fewer tokens; they come from this folder, nothing is
  downloaded, and they run one small script of it while you work. Yes:
  `node devtoolbox/install.cjs`. No: `node devtoolbox/install.cjs --no`, and
  nobody asks again. Never install it unasked, and never hold up what was
  asked of you for it.
- **Without it**, and in any other assistant: read
  `devtoolbox/skills/<job>/SKILL.md` before the job.
- **Keep it true.** When a job teaches what the next session would have to find
  out again (a new feature or area, a new way to build, test or work, a trap
  that cost real time, a rule or skill that is wrong), or the user states a rule
  ("from now on...": gone when this session ends, so never just say "noted"),
  end that answer by proposing to record it, in one question: **what** you
  would add or change, **why** (what happened), and **what for** (what it saves
  next time). Write it only on a yes, here or in `docs/rules/` or the skill, in
  the same commit as the code; never on your own. Small things are not worth a
  question. `update-devtoolbox` is how.

## Every request gets attempted, in the order it was asked

Ivan interrupts mid-task with new requests. None of them are cancellations of
what is already running, and none of them are optional.

- **Acknowledge immediately, in one line.** "Copied — finishing X first." He is
  not asking for a status report, he is checking the request landed. Silence
  reads as ignored.
- **Then finish the thing already in hand** before starting the new one, unless
  he says he wants it now — in which case the new one goes first and the
  interrupted one goes back on the list.
- **Keep the list.** Every outstanding request stays on it until it is done or
  he drops it. Do not silently reorder it, do not quietly narrow it, and never
  end a turn having done four of the six things without saying which two are
  still open and why.
- Ending on the easy half and calling it done is the failure this rule exists
  to prevent. It has happened repeatedly and it is what he asks for by name:
  _"attempt all my requests"_.

## Go all the way. Come back when it is done, or when you are stuck

Ivan does not want progress reports. He wants the work finished. Coming back
mid-task with a fragment — one file changed, a cause named, a question that has
an obvious answer — is what he calls _de buchito en buchito_, and it is the
thing he asks for by name to stop.

- **Interrupt him for exactly one reason: you cannot advance.** A real block —
  a decision only he can make, a credential, something that needs his ears or
  his window. Not "here is what I found so far", not "shall I continue", not a
  summary of half the work.
- **Everything else, keep going.** Found the cause? Fix it. Fix needs four
  files? Change four files. Type-check fails? Fix it. Suite red? Fix it. Then
  come back, once, with the whole thing done.
- **A question you can answer yourself is not a question.** Pick the sensible
  option, say which one you picked in the final answer, and move on.
- The failure this prevents: a turn that ends with the diagnosis written up
  and nothing repaired. He has to read it, say "yes obviously", and wait
  again — twice the time for the same result.

## The change first. Tests after he is happy with it

What he asked for goes in, and he gets to look at it. Only once he is
satisfied does the suite get run, read or added to.

- **Do not stop mid-request to chase a red suite.** A failing test while he is
  waiting to see a change is a detour, and he has said so while waiting:
  _"I am waiting for this no tests"_.
- Type-check and lint as you go — those are seconds, and they catch what would
  otherwise reach his window broken. Running the whole suite, reading its
  failures and writing new cases is the part that waits.
- When he says the change is right, run everything, fix what broke, and add
  the cases that would have caught it. Nothing gets committed with the suite
  unexamined — the rule is about the order, not about skipping it.

## Response format

**Ivan is a programmer of thirty years who hands the code over and judges the
app.** While an assistant works he is not reading the diff, the files or the
symbols, so a report written in those terms makes him stop and dig to find
out what changed. Write every answer about the running app.

- **Say what changed in terms of what he can see, hear or do** — "the loudness
  readout showed a plus in front of a minus number", not the identifier of the
  string that did it. No file paths, no function names, no flags, no protocol
  or wire detail, no class names. If a name has to appear at all, it is because
  he has to type it.
- **Do not narrate the reasoning.** He wants the result and anything he has to
  act on. The measurements, the mechanism and the trade-offs belong in the
  commit message and the code comments, where they are already required — not
  in his terminal.
- **Decide the small things.** A choice he has no stake in is not a question:
  pick it, say which in one line, and move on. Bring him a decision only when
  it is genuinely his — money, a release, something destructive, or something
  only his ears can settle.
- Yes/no question → the direct answer in the FIRST sentence.
- Simple fix → 1–3 sentences. Complex task → short bullets.
- Never re-explain what Ivan just said, never enumerate options when one is
  clearly best — recommend it in one sentence.
- Final line of every response is a verdict, nothing after it:
  - `Status: DONE` — **only when nothing at all is outstanding.** Not one
    request left on the list, nothing owed, nothing waiting on Ivan, no test
    unwritten, no check unrun, no "pending your launch". If a single item is
    still open, this is the wrong verdict.
  - `Status: IN PROGRESS — Pending work: <what remains>` — required work is
    still open and the agent can advance it. Keep working while it can.
  - `Status: BLOCKED — Pending work: <items>; Needed: <input or external change>`
    — the agent cannot advance without it.

- **Never use `TASK DONE`, or combine a completion verdict with pending
  work.** Completing a review, diagnosis, implementation step, or individual
  request does not complete the whole outstanding request list. A review alone
  can be done when that is all Ivan requested; it does not complete a requested
  fix. Required implementation, regression coverage, verification, commit and
  push remain part of a change request until completed or explicitly removed
  from scope by Ivan. Required visual or listening verification also counts;
  waiting for his window, ears or approval means blocked, not done.
- **Do not invent an approval step.** A request to fix or change something
  authorizes the ordinary implementation and relevant verification. A request
  only to review or explain remains read-only. Ask only for a genuinely missing
  decision, access, or action that is not already authorized.

- **Whenever anything is outstanding, say what, on the verdict line.**
  `Pending work:` then the actual items — every request still on the list,
  every check not yet run, every thing needing Ivan's window, his ears or his
  decision. Name them; "some follow-up remains" is not a list.

  The failure this exists to stop is a turn that reads as finished while work
  is still open. `Status: DONE — pending your launch` is the exact shape of
  it: the verdict says done, the clause after it says otherwise, and the open
  item is one dash away from invisible. It is also how four of six requests
  get reported as six.

## UI work — the rules the tests cannot enforce

Every UI defect that shipped in this project passed the whole test suite.
Tests query by role; they cannot see size, colour, placement or taste.

- **Look at every UI change before claiming it done, however small** — at its
  normal size and at the extremes it can reach (fullscreen, the narrowest
  panel, the longest of the twelve languages), first frame included. If it
  cannot be looked at, say so; do not report it done.
- **Impressive, never basic.** The first version of anything visual is never
  the one to show.

## Verification discipline

- A null test needs a positive control beside it, or "found nothing" is
  indistinguishable from "removed everything". The separation packing bug
  passed a perfect-looking null test by returning zero for every input.
- When a runtime fails opaquely and a proven alternative exists, switch —
  three instrumented attempts on onnxruntime-web lost to onnxruntime-node,
  which a bench had already validated on this machine.
- Model/weight licences are verified at the author's own repository, never a
  mirror's tag. Undocumented is not permissive; this app is sold.

## Fix the cause. Never the symptom, and never with a timer

A fix that makes the symptom go away without naming what caused it is not a
fix — it is the bug, rescheduled. Ivan calls these crappy solutions and he is
right: every one of them costs a second debugging session on the same defect,
later, with less context.

- **NO `setTimeout`. NO `setInterval`. NO EXCEPTIONS.** Not to "let state
  settle", not to retry until something is ready, not to defer work until
  after a render, not as a deadline, not as a fallback, not "just this once
  because the event might not come". If you are about to write a duration in
  milliseconds to decide _when_ something happens, stop: you are guessing at
  another machine's speed and you will guess wrong on the machine that needed
  you to be right. Wait on the event, the promise, or the state that actually
  says the thing is ready. If no such signal exists, that is the bug — find it
  or add it.

  This rule used to carry an exception for "a real deadline", and the
  exception is what produced timers. It is gone. Do not reintroduce it, do not
  argue the case in a comment, and do not smuggle one in as a "watchdog". An
  `AbortSignal`, an event listener, a promise, or `requestAnimationFrame` tied
  to something being painted are how waiting is spelled here.

  `src/renderer/library` and `src/common/library` contain none, and the queue
  bug reported as "a timer going crazy" turned out to be `shuffle()` putting
  the playhead at a random index. That is the pattern: what looks timed is
  almost always something recomputing itself.

- **Read the function that is wrong before patching the one that calls it.**
  The same queue bug got a real but secondary fix in `retargetQueue` first —
  it did re-shuffle on every track change and that needed fixing — while the
  actual cause sat in `shuffle()`, four lines that contradicted the doc
  comment directly above them. When a function's comment and its body
  disagree, the body is the bug; do not work around it from outside.
- **A fix you cannot explain is not finished.** State the cause in one
  sentence — "the playhead landed at a random index because the whole run was
  shuffled and then searched" — and put it in the code as a comment. If that
  sentence cannot be written, the cause has not been found yet.
- **Do not narrow a request to the part that is easy to fix.** Reporting the
  symptom gone while the cause is untouched is the same failure as ending a
  turn on four of six requests.

## Coding standards (the generic core)

- Strict TS: no `any` (use `unknown` + guards), no `!` non-null, no
  `@ts-ignore`, no `==`, no `var`, no empty `catch`, no dead code, no
  `console.log` left in source (the one exception: context-rich
  `console.error` before an error is flattened for the user).
- No `eslint-disable` without an inline justification.
- Files stay under 500 lines unless there is genuinely no seam.
- Comments state what the code cannot: constraints, measured numbers, the
  failure the code prevents — never what the next line does.
- Reusable, but never flag-driven: a component that needs mode flags to behave
  two ways is two components.
- Every user-facing string goes through i18n, every supported locale in the same
  commit.

## Never read the built binaries

Do not open any `.exe`, `.dll`, `.asar`, or anything else in
`release/build/`. They are a hundred megabytes of binary and reading one burns
an enormous amount of context for nothing.

Everything worth knowing about them is available through commands:

- size and timestamp — `ls -la`
- product name, version, company — `(Get-Item <path>).VersionInfo` in
  PowerShell
- whether the build worked — the exit code and the log

## His window is live

- **Do not run the app yourself.** I run it. Tell me when something needs a
  real launch to confirm, and say plainly what has and has not been verified —
  passing tests are not the same as a working window.
- **Work in a worktree, never in main's checkout.** A renderer save
  hot-reloads his window; a save under `src/main` or `src/common` restarts
  main and cuts his audio for seconds. A half-made change there is his window
  going white, not a private state.
- **One heavy job at a time on the machine.** Full test runs, production and
  native builds belong to session 0, one after another.
- **Text holding a `$`, a backslash or a backtick never travels inside a shell
  command** (`node -e`, a heredoc, a quoted script): the shell mangles all three
  without a word. Any way of writing it that keeps every byte is fine.

## Before touching an area

Read the area's rules first, each earned the expensive way:

<!-- prettier-ignore -->
| Touching | Read in `docs/rules/` |
|---|---|
| `pnpm dev`, main, preload, the CSP, a script that edits files | `dev-runtime.md`, `scripted-edits.md` |
| anything on screen | `ui-work.md`; fonts and text sizes: `typography.md` |
| `native/`, the engine's formats | `engine-native.md` |
| engine setup, its helper, permissions, updates, quitting | `engine-install.md`, `engine-slot-ladder.md` |
| what must go on with no window, the sound core | `sound-core.md` |
| Equalizer APO, a device's own effects | `engine-effects-and-apo.md` |
| `src/common/dsp`, presets, the rack | `dsp-wire-and-placement.md`, `dsp-stages.md`, `dsp-game-filter.md` |
| anything that sets a level, or switches while playing | `dsp-leveling.md`, `dsp-fades.md` |
| the sound chat | `tune-with-ai.md` |
| the EQ; the graph | `eq-layers.md`; `graph-drawing.md` |
| the Room | `room-engine.md`, `room-presets-and-page.md` |
| scenes, worlds, looks | `scene-engine.md` |
| builds, the installer, the bundled Equalizer APO, CI | `build-and-package.md` |
| bug reports | `bug-reports.md` |
