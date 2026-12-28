# What a bug report carries

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **A bug report carries everything since the previous one, never a tail.**
  A user's report held a hundred and twenty lines of the playback host and
  nothing about an engine that had failed an hour earlier. Main now takes
  every entry from the last delivered report's gather moment onward
  (`takeLogSince`, capped at 2000 newest lines with a count of what was
  left out) from both halves of the app log (`main.log` rotates into
  `main.old.log` at a megabyte), the engine's own `engine.log`, and the
  helper's `setup.log` — one line per elevated run, appended by the helper
  itself (`note_run`), including a declined prompt. The mark is
  `bug-report-mark.json` in userData, written only when the window says the
  report left (`BUG_REPORT_DELIVERED`, sent on copy, mail and issue) with the
  `gatheredAt` that report carried — a dialog closed without sending must not
  move it, or the lines it showed are in no report at all. The app log is
  local time without a zone and the native logs are UTC; `lineTime` reads
  both as instants, and a line with no timestamp belongs to the entry above.

- **A bug report has to be able to answer "the engine is on and I hear
  nothing".** Reports could not: the app threw away the engine's own `reason`
  for passing an output through, logged nothing about the engine at all, and
  attached a hundred and twenty lines of whatever had happened last. The
  report now carries an Outputs section built from all three sources
  (`common/engineReport.ts`: Windows' device list, the setup helper, the
  engine's statuses), the microphones beside them — each with its id, which is
  all the setup log names a device by, and whether Windows has an effects key
  for it (issue 114 came with none of that) — and the tail of the engine's own
  `engine.log`, and main logs every engine status change, every helper
  command and result, the automatic enable and the automatic restart. Anything
  added to that section is somebody's machine in a public issue: keep it to
  what a diagnosis needs, and it goes through `redact` like the logs.
