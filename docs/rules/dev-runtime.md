# How pnpm dev runs, and what reaches the running window

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **The dev binary's name is stamped by `.erb/scripts/name-dev-electron.ts`.**
  It edits the version resource of `node_modules/electron/dist/electron.exe`
  and must never rename the file: Electron decides `app.isPackaged` from the
  basename, so a renamed binary puts development into packaged mode and the
  window stops opening.

- **In dev, the renderer hot-reloads and the main process does not.** Main runs
  through `ts-node` on `dev-main.cjs` and is restarted by electronmon, which is
  told what to watch by the `electronmon.patterns` list in `package.json` —
  everything is excluded and then a few paths are added back. `src/common` is
  now one of them, and was not: the renderer picked up a change there instantly
  while main kept running the copy it loaded at startup, so the two processes
  disagreed about the same module. That fails _quietly and wrongly_ rather than
  loudly — a new voicing profile came back from `SET_VOICING` as an invalid
  parameter because main's copy of the profile list was minutes old, and the
  quick pick reverted with no message. If a change to `src/common` seems not to
  have taken effect, restart `pnpm dev` before believing anything else; the
  pattern list only takes effect when electronmon starts.

- **A landing can overflow the dev restarter's watcher, and used to leave
  main on the old code for hours.** electronmon watches the whole checkout
  with one recursive `fs.watch` — worktrees and builds included — and a
  landing that rewrites twenty files overflows Windows' change buffer, which
  arrives as one change with no name. Unpatched, watchboy reported nothing
  then, and dropped most of the files it was told about by name for being
  older than the newest file seen; on 2026-11-26 main ran 15:00's code until
  19:27 through two landings while the window hot-reloaded, and refused what
  the new window sent. No quit was involved: none was asked for.
  `patches/watchboy@0.4.3.patch` re-checks every watched file on a nameless
  event and judges each by its own mtime (`devMainRestartWatch.test.ts`);
  `patches/electronmon@2.0.4.patch` restarts main for a loaded file that
  comes back after a removal, and prints `waiting: the app has not quit...`
  for each change dropped while it waits on a quit
  (`devMainRestartMonitor.test.ts`). Main logs `FluidEQ is quitting:` when
  it holds a quit for its writes and again when it lets it go — a first line
  with no second is a quit that stalled. A change to either patch reaches
  `pnpm dev` only after `pnpm install` in that checkout and a restart.

- **In dev, the Studio's chats outlive a main restart; a real quit ends
  them.** Under electronmon each chat's Claude Code runs beneath a helper
  started apart from main (`chatRelayBoot.cjs`, Electron as Node), through
  PowerShell's `Start-Process` so it inherits none of main's handles - a
  plain spawn carried DevTools' 127.0.0.1:9222 into it and no later main
  could open DevTools - and
  the main that follows reconnects through `studio-chat/relay.json` and
  takes every chat up where it was: the reply being written, a question
  still waiting, the queue (`chatSessions.ts`, `chatAdopt.ts`). A reply
  whose Claude Code ended in the gap with the reply still open, or was gone
  with its helper, is sent again once, on the brief file it was started
  with; the reply says which happened (`restarted`), and one already sent
  again is never sent a second time. Tune with AI's tunings keep what their
  conversation measured on disk (`sound-chat/facts`), so a reply taken up
  can still put on a measured draft. Electronmon's
  `reset` message is what tells a restart from a quit; any other quit kills
  the helper by its pid with everything under it. With no chat running
  (their panes closed, `chatRest.ts`), main lets the helper go once every
  Claude Code under it has said it ended, and the next chat starts a new
  one: an Electron of its own was kept for nothing. With no main connected,
  the helper lets a chat between turns go at once and one mid-turn at its
  turn's end, then writes what nobody collected to `relay-left.json` and
  exits. A tool call that lands in the gap fails (the door is in main).
  Installed builds have no restarter and keep the chats as main's own
  children (`chatLauncherFor`). Never hold main back to keep a chat alive:
  a stale main is the voicing-profile bug above.

- **A new build-time variable blanks the running dev window.** `process.env.X`
  in the renderer is replaced at compile time by the list in
  `.erb/configs/public-env.ts`, read once when `pnpm dev` starts. Add a key to
  that list and reference it from a renderer-reachable module, and the dev
  server already running leaves the raw `process.env.X` in the bundle — the
  renderer has no `process`, the module throws on load, and the window goes
  white with nothing in the console that names the cause. Restart `pnpm dev`
  before believing anything else; this is what emptied the window when
  `FLUIDEQ_API_URL` was added.

- **A change to the window's Content-Security-Policy reaches the dev window
  only after `pnpm dev` restarts.** The policy is delivered twice: main's
  response header, which electronmon restarts with main, and the page's own
  meta tag, which the renderer's webpack config writes from
  `contentSecurityPolicy()` once, when the dev server starts — and which a
  packaged build cannot do without, because Electron sends no headers for
  `file://` (016b474d8). Both must allow a load, so a dev server older than
  the change keeps refusing it. On 2026-09-30 Help's two films read "could not
  be loaded" in the dev window while the 2.0 build played them. Judge a build
  by its `release/app/dist/renderer/index.html`, never by the dev window.
