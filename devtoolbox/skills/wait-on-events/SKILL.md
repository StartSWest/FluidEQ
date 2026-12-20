---
name: wait-on-events
description: "Waiting, retrying or debouncing without timers."
---

# Waiting on the thing, never on a clock

The project rule (always on, in CLAUDE.md): no `setTimeout`, no `setInterval`,
no exceptions, not as a deadline, not as a fallback, not as a "watchdog"
(`noTimers.test.ts` fails on one). A
duration in milliseconds deciding WHEN something happens is a guess at another
machine's speed. Wait on the event, the promise or the state that says it is
ready; if no such signal exists, that is the bug: find it or add it. The whole
source tree holds no timer; the three comments that mention one explain why it
was taken out (`src/main/signedAutoUpdates.ts`, `src/renderer/dsp/DspMasterGraph.tsx`,
`src/renderer/karaoke/karaokeAudioClock.ts`): read them before writing anything
time-shaped.

## The patterns already in the code, by layer

**In the window**

- Yield inside a long loop: `src/common/nextTask.ts` (a message posted to
  yourself; not `requestAnimationFrame`, which a minimised window never runs, so
  a loop waiting on a frame parked holding 85 MB; not a timer, which a hidden
  page runs once a second at best). Pass the job's `AbortSignal` so a
  cancellation lets go at once.
- Wait for layout or motion to finish: `transitionend` / `animationend`
  (`src/renderer/help/live/HelpLiveSurface.tsx`, `TourLiveFigure.tsx`), and
  `ResizeObserver` / `MutationObserver` for a size or a node to change.
- Something painted: `requestAnimationFrame`, but only for work tied to a
  painted frame, never as "a little later".
- Musical time: the audio context's clock, never wall time (`karaokeAudioClock.ts`:
  a count-in is a tempo).
- "Hold until it is old enough": compare a stamp when the next event arrives
  (`DspMasterGraph.tsx`), instead of scheduling the release.

**In main**

- The machine waking or the window coming back: `src/main/comeBackSignals.ts`
  (powerMonitor and focus events), used by updates, sharing, scene media.
- A file or folder changing: `fs.watch` (`engineHealth.ts`, `apoDiskSync.ts`,
  `memberScenes/projectWatcher.ts`); a rebuilt preload is noticed the same way.
- A window ready: `once('ready-to-show')`.
- Network, sign-in, a child process: their own promises and `AbortSignal`
  (`account/authClient.ts`, `oauthLoopback.ts`).

**In the engine and the DSP host (native)**

- The DLL waits on `FindFirstChangeNotification` for its config folder; it is
  told a config changed, never polls.
- The host's threads sleep on doorbells (`native/dsp-core/include/fluideq/doorbell.h`):
  the audio callback arms one (an atomic store, no system call) and it is rung
  after the period is handed to the device. A new worker fed from the callback
  needs its ring, or it sleeps forever.
- Device changes: endpoint notifications and the session's own disconnect
  callback, never a retry rate.

**In the setup helper**

- Retries wait on `settle` (`native/system-apo/setup/retry.h`): returns when
  `Audiosrv` and `AudioEndpointBuilder` are no longer pending, as the service
  control manager reports; a service restart waits on `NotifyServiceStatusChange`.
  Chosen over a fixed pause; never add one.

## When it looks timed

It is almost always something recomputing itself. The queue bug reported as "a
timer going crazy" was `shuffle()` putting the playhead at a random index.
Before patching, read the function that is wrong, not the one that calls it;
when a function's comment and its body disagree, the body is the bug.

## Finishing the fix

- State the cause in one sentence and put it in the code as a comment. If you
  cannot write that sentence, the cause has not been found.
- Fix the cause, not the symptom; never narrow the request to the part that is
  easy to fix.
- A bounded wait in a tool script (a headless capture) counts painted frames or
  events, not milliseconds: the `look-at-ui` skill's `shot.mjs` is the example.
