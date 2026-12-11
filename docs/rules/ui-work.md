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
- **Ink is chosen from the ground the words really stand on, never from the
  setting that usually decides it.** The Compact player took its ink from the
  Brightness alone: a white window with see-through panes over a night scene
  wrote dark words on dark grey glass, 2.5:1, and its lit keys and chips sank
  with them. Wherever a surface can let something else through (glass over a
  scene, a scrim over a picture), work the ground out from its layers - the
  pane's colour, its share, what is behind it, any shade - for each place
  words stand, and decide by the worst of them, not their mean: a sky over a
  dark ground, averaged, chose white for keys standing on the sky
  (`player/ampGround.ts`). Keep the setting's own ink while it reads; turn
  across a band and on a smoothed reading, so a beat or one bright frame
  never flips it; and have it right in the commit that changes the ground,
  not a frame later.
- **A turn of ink changes colours and nothing else.** The two sides of the
  window must lay out identically wherever one window can wear both: the
  white window's raised tab keys were a few pixels off the dark window's
  underlined tabs, so the Compact player's sound row would have jumped
  whenever the scene behind it changed. Read every element's box on each
  side of a turn, both ways, and accept only none moved.
