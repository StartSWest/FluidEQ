# The sound core: what goes on with no window

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **Whatever decides the sound runs in the core from launch, and never
  changes hands** (Ivan, 2026-12-26: "todo debe ser desde ya corriendo en el
  core, y el ui solo sirve para manejar el core"). A job that answers
  something happening by itself (a song changes, a game comes to the front,
  an output is plugged in, a track ends, Windows ends the session) lives in
  `FluidEQ-Core.exe` (`native/core`) with the window open, minimised or
  gone; the window and Electron's main show its state and send what a hand
  changed. Never "in the window while it is in sight and elsewhere while it
  is not", and never "in main now, handed to the core when Electron leaves":
  the moment of a hand-over is where a song is cut, a change lands late or a
  level jumps, and no test hears it. A job not moved yet stays where it is
  and keeps the window loaded for whoever uses it, which is no hand-over
  either. So memory work starts by moving the job, never by unloading what
  still runs it.

- **One main to a core, and the core ends when its main does.** It is
  started with `--main <pid>` and hears that process end as well as its
  connection close, whichever Windows says first, because a core left
  holding the engine's line for a FluidEQ that died before connecting keeps
  an EQ on every output with nothing left to take it off. A second
  connection is turned away, not adopted. A core started while the one
  before it is on its way out waits for it (one mutex an install), so the
  old one's reset always lands before the new FluidEQ writes its sound.

- **The quit recipe is data, pinned on both sides.** What a quit undoes
  (`quitRecipe` in `engineQuitReset.ts`) travels to the core as one line and
  the core carries it out when main ends without doing so itself: a crash
  and End task ran nothing before, and under Equalizer APO the EQ stayed on.
  `soundCoreWire.test.ts` and `core_recipe_test.cpp` hold the same bytes of
  that line, and `engineQuitReset.test.ts` holds the recipe to main's own
  reset on a real folder. Change what a quit removes and all three move in
  that commit, or the core leaves a file behind that plays on an output
  after FluidEQ has gone. The core refuses a recipe whose names are not bare
  file names: it only ever writes inside the engine's own folder.

- **A core lost while FluidEQ runs is a fault, and the one change of hands
  there is.** A core whose line to main broke cannot tell that from main
  ending, and takes the sound off as it goes; so main then holds the
  engine's line itself and writes every output's sound again
  (`soundCore/engineLine.ts`). Where the core cannot start at all, main
  holds the line as it always did. Neither is a path to design a feature
  on.

- **A system-wide key is the core's to hold and main's to act on, and the
  rule for which keys may be held is written twice.** The on/off key was
  Electron's, held for a window and sent to that window to be acted on: it
  did nothing while the window was reloading, hung or gone, and it went the
  wrong way when the window's copy of the switch was behind. The core holds
  it now (`keys.h`, `session_window.cpp`) and says each press; main, which
  has the switch's position, presses it (`powerSwitch.ts`) and tells the
  window. Main sends the key in Windows' own numbers (`hotKeyOf`), and the
  core decides again whether that key may be held at all, because a key
  held system-wide is taken from every other program and the pipe must
  never be a way to take the keys somebody types with. The two rules are
  one table in two tests (`common/engineKey.test.ts`, `core_keys_test.cpp`):
  change which keys are offered and both move, or a key can be picked that
  never works. A number Windows knows a held key by is used once, so a
  press still in the queue is never told under the next key's name.

- **A second output belongs to FluidEQ, never to a window, and nothing of a
  page's life closes one.** Main keeps which outputs are chosen and how loud
  each plays (`secondOutputKeeper.ts`, in `second-outputs.json`) and keeps
  them playing from the first reading of Windows' outputs, through an output
  plugged in or pulled out and the main output moving, with a window or
  without one; the window shows what main says and sends what a hand
  changed. It was the window's: the page kept the choice in its own storage,
  asked main to start each output under a token, and main closed every one
  when that page went, reloaded or crashed, so nothing could put the window
  away while one played. Not in the C++ core yet, and on purpose: how one
  plays depends on each output's own profile and on the engine's health,
  which main still writes and reads, and they move to the core with those
  (the outputs part). Until then there is still one owner from launch to
  quit, which is what the first rule asks. A start asked for from inside
  "everything was closed" waits for the change of output that closed them
  (`ipc/outputMirror.ts`): never wait on it from inside that change, and
  never stop by endpoint an output that is nobody's any more, since the same
  endpoint may already be opening again.

- **Never run a second FluidEQ on the machine to try the core.** Both would
  want the one engine line (`\\.\pipe\FluidEQ-Engine-Owner`), and the copy
  ending would empty the engine's folder under the FluidEQ somebody is
  listening through. A copy run beside the one in use starts no core
  (`besideCopy.ts`). The core is proved on pipes of a test's own names, with
  the engine's own end of the line compiled in (`core_host_test.cpp`).

- **The core's targets are declared in its own folder**
  (`native/core/CMakeLists.txt`, `native/io/CMakeLists.txt`). The top
  `native/CMakeLists.txt` is one of the files the DSP receipts fingerprint,
  and a source listed there makes both receipts stale for a change that
  touches no sound.
