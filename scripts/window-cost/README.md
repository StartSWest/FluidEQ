# What the window costs

One command says what FluidEQ's window costs from the files an installer
ships: memory by process, the work it does at rest and with music, and how
long it makes somebody wait. Every change that is meant to make it lighter or
faster is compared with the same command, before and after.

```powershell
pnpm measure:window
pnpm measure:window --out before.json
pnpm measure:window --only quiet,music --runs 3 --out after.json
node -r ts-node/register/transpile-only scripts/window-cost/compare.ts before.json after.json
```

It needs a production renderer (`pnpm build:renderer`, or `--dist <folder>`
for one that is already built) and Chrome or Edge. It starts no FluidEQ: the
window's page runs in a headless browser with a profile of its own, one at a
time and below normal priority, and `harness/` answers what the page asks of
the main process. Nothing appears on screen and nothing is heard.

## What is real in it, and what is not

- **Real**: the window's script, styles, workers and worklets, byte for byte;
  the preload; the whole live capture, fed two bars of music or silence; the
  Library's store and its queries, over 14,000 invented songs.
- **Stood in for**: main, the engine and the player elsewhere. Main's own
  memory and the audio engine's are not in these numbers; `probe-app.ps1`
  reads them from the FluidEQ somebody has open.
- **Changed in the page**: its content policy, so it may reach the local
  server, and the address of the Library's covers.
- **Graphics**: in software by default, so nobody's card is taken while they
  work. A visualizer then does not draw and the graphics process's numbers
  only compare with themselves. `--gpu` uses the card, on a PC nobody is using.

**At rest is not as it opens.** "just opened" is read in the first ten
seconds of silence, while a graph still draws at the display's rate; "left
alone" after fifty, past every rest there is. The first was once told as the
second.

**The first opening of all puts on the theme FluidEQ comes with**, and its
graph over whatever was there. A visualizer or a style is therefore chosen
after it and the window opened again (`openPage.ts`), and a window that ends
with another look on stops the run: "a scene on the graph" was once the
theme's graph.

**Over a remote desktop every window is drawn 32 times a second**, and maybe by
another card: 240 a second on the PC's own screen, measured 2026-12-23. Memory
and one window against another still hold there; what the window spends at rest
or with music, and how smooth it is, do not.

`rest.ts` says what an eye could tell of that rest: how evenly the pet and
the graph are drawn in silence, and how soon the first drawing comes when
music does.

## Reading it

Each number is the middle one of its runs with the least and the most beside
it. "PC busy" is how much of the whole computer was in use: run it on a quiet
one, and take a result with a wide spread again rather than averaging it.

|                     |                                                             |
| ------------------- | ----------------------------------------------------------- |
| window, graphics MB | each process's private memory after a collection            |
| window, graphics %  | of one processor core                                       |
| commits/s           | how often React changed the page; at rest it should be none |
| answer              | from a press or a key to the paint that shows it            |
| longest gap         | the longest the window drew nothing                         |

`--rounds 20` goes round every page twenty times and reads the page's memory
after each: what climbs from the second round on is never given back.

A state nobody looked at can be another state's numbers: a dialog over the
page once had the gallery measured as what was under it. "dialogs up" names
them, and `--shots <folder>` keeps a picture of each state as it was read.

`scenes.ts` goes through twelve visualizers, back over them and off to a
graph style, and says what they left in memory beside a window that went as
many steps through styles alone. `--keep` is its control: nothing is let go,
and it has to climb.

`--looks <folder>` dresses the window in a bought look, from a folder with its
pack in it, for what a theme costs beside the plain one.

## Where the time goes

```powershell
pnpm measure:window --only music --gpu --profile spent
node -r ts-node/register/transpile-only scripts/window-cost/spentBy.ts spent/EQ-music.cpuprofile <folder of the maps>
```

`--profile` adds, after everything else is read, how much of a core each of
Chromium's threads took, and keeps the page's own profile for `spentBy.ts`.
A shipped script has no names left in it: build the renderer with
`--devtool hidden-source-map`, which changes nothing in it, and give
`spentBy.ts` that folder.

## The styles a page brings

```powershell
node -r ts-node/register/transpile-only scripts/window-cost/pageStyles.ts --dist <folder>
```

A production build reads a page's own styles when the page is opened
(`.erb/configs/webpack.pageStyles.ts`). This opens every page in a window of
its own and asks each rule still waiting whether it would have dressed
something there. The answer has to be none; "dressing something", beside it,
is the same question put to the rules already read, and is never none.

## The app somebody has open

```powershell
powershell -NoProfile -File scripts/window-cost/probe-app.ps1 -State "minimised, music"
```

Reads Windows' own counters for the installed FluidEQ and everything it
started, and touches nothing. The app's log also books its processor time to
each page (`Performance:` lines); the memory at their end adds up working
sets, which count Chromium's shared pages once per process.
