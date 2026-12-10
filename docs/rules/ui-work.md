# UI work

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

## UI work — the rules the tests cannot enforce

Every UI defect that shipped this project passed the whole test suite: an
unsized SVG that filled the tab, buttons with no class, a panel buried in a
closed popover, three waveforms crushed into a 27px strip, the loud style on
the decline button. Tests query by role; they cannot see size, colour,
placement or taste. Therefore:

- **Verify visually before claiming done.** In dev the app exposes DevTools on
  `127.0.0.1:9222`; probe the DOM, computed styles and canvas pixels of the
  running window. "Compiles and tests pass" is not a UI verdict.
- **Every UI change gets reviewed on screen, however small.** A fifth pill
  added to a row of four overflowed the look editor and squeezed the other
  four into unreadable stubs; one line of markup, and nothing in the suite
  could see it. Before claiming any UI change done — a new control, a new
  option in a list, a label, a spacing tweak — look at it in the running
  window at the normal size AND at the extremes it can reach (fullscreen,
  the narrowest panel, the longest translation), and confirm it wraps or
  scrolls rather than clipping, keeps the design's spacing and emphasis, and
  breaks nothing around it. If it cannot be looked at, say so; do not report
  it done.
- **Impressive, never basic.** The first version of a visualizer, a scene
  or a control is never the one to show: a row of rhombi, a straight cable,
  a grey wedge for a headlight beam, a hairline for a firework tail — every
  one of those shipped to the window and every one was sent back as "sucks".
  Before showing anything visual, look at it as the harshest critic in the
  room would: does it read as the real thing (a bridge with foundations,
  cables that drape, a road with markings and a dashed centre line), does it
  move with the music in more than one way (level, beat, bass and treble
  separately), does it keep its shape at every size and in the mirror, does
  it have depth and light. If the honest answer to any of these is no, it is
  not ready — fix it before the screenshot, not after the complaint.
- **Reuse the app's existing classes; never invent a style.** `button small` is
  the filled accent, `button small subtle` the quiet outline — measured, not
  assumed: when a style misbehaves, read `getComputedStyle` in the live window
  instead of reasoning about the cascade.
- **Results and controls live on the surface where the work happens.** A stems
  panel inside a closed popover, a fader hidden behind a menu — each read as
  "the feature did nothing". If it is the product of a long-running action, it
  must be visible when the action completes.
- **Any long-running action shows progress from its first second**, is
  cancellable, and can be sent to the background; a click that visibly does
  nothing is a bug regardless of what runs underneath.
- **Emphasis follows recommendation**: the suggested action wears the loud
  style, the decline wears the quiet one.
