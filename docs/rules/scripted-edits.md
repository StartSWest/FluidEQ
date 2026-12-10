# Scripted edits, in-place writes and other code traps

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **Scripted edits through `node -e` inside Bash mangle `$` too** — template
  literals in generated code (`` `${x}` ``) come out as empty holes and the
  file is silently corrupted mid-expression. Same rule as below: anything
  containing `$`, a backslash or a template literal goes through the Write and
  Edit tools, never through a shell-quoted script.

- **Shell mangles `$` _and_ `\` in scripted edits.** Writing Sass through
  `node -e` with `$primary-lighter` in the string silently corrupts it, and so
  does a Windows path — `resources\equalizer-apo` came out as
  `resourcesequalizer-apo`, and a `\r` inside a search string stopped it
  matching. Both fail _quietly_: the replace simply does not happen. Use the
  editing tools for anything containing `$` or a backslash, which means every
  stylesheet and every `.nsh`.

- **A script that rewrites a source file in place can kill the running app,
  and the error names neither the file nor the script.** A file is briefly
  half-written — on Windows it is extended before the bytes land, so it reads
  as thousands of NUL bytes — and anything that loads it in that instant sees
  garbage. Main loaded a locale file mid-write and died on
  `RangeError: Invalid string length`, thrown inside TypeScript's own
  diagnostic formatter while it tried to render an error for a file of nulls:
  no filename anywhere in the trace, and by the time anyone looks the file is
  whole again and the tree type-checks clean. It cost a window and twenty
  minutes. Anything that edits a source file — a locale script, a codemod —
  writes to a temp file beside it and renames, the way `asyncWriter` and the
  Studio's notes writer already do.

- **`pnpm add` needs `-w`** at the workspace root.

- **Do not stream a download through `pipeline`.** `fetch` + `pipeline` crashes
  inside Node's HTTP parser on `assert(!this.paused)` when the disk is slower
  than the socket. Every byte arrives first, so the file is complete and the
  process dies afterwards, which looks exactly like a flaky mirror and is not.
  `await response.arrayBuffer()` and write it; nothing fetched here is big
  enough for streaming to be worth the trouble.
