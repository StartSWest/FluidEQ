# Drawing the graph: band labels, slider frames, scales, the analyser

Part of the project rules (`CLAUDE.md`, at the root). Read it before touching this area; a new rule about it goes here, in the same commit as the code.

- **A band's label stays where it was put, above or below its dot, never
  beside it** (`bandLabelLayout.ts`). Each label remembers its home (where
  the first layout put it) and its last place; a label moved off its home is
  placed first, the dragged one before all, and the rest go back home the
  moment there is room (Ivan, 2026-10-03: "they need to return to original
  places if they can", "never do the side move always top or bottom"). The
  dragged label ignores the dots and pins it passes and is pressed against the
  plot's edge rather than flipped: on the 31-band layout it used to jump from
  top to bottom at every neighbour. Labels keep off the genre pins and the
  analyser's key (`legendPlace.ts`, noted by the frame that paints it), and a
  reset of the EQ lays them out fresh (`bandSetReplacement`, counted on INIT)
  instead of remembering the bands it replaced.

- **A slider's edit is drawn in the same frame as the slider** (Ivan,
  2026-10-03: "if I move the slider the curve movement has a lag"). The band
  sliders used to send their edits inside `startTransition`, and React throws
  a transition away whenever a newer update arrives: while the hand kept
  moving, the curve caught up only when it stopped, while a drag on the curve
  moved the slider at once. `showGroupEdits` dispatches directly; keep it out
  of a transition (`bandSliderStepsShowAtOnce.test.tsx`).

- **The graphs have two fixed scales and their own analyser.** The EQ's ±20 dB
  on the left never stretches, and never cuts either (Ivan, 2026-09-25: "it
  needs to draw completely"): `eqGainScale` gives ±20 the middle eight tenths
  and compresses ±20 to ±60 into the tenth at each end, slope-continuous, so an
  output curve under a deep preamp is drawn whole. Only the EQ's own drawing
  uses it — curves, handles, genre pins, the gain grid and labels, Smart EQ's
  correction limit; the analyser, the presence lines and every scene keep the
  plain ±20 `gainScale`, which the live wave is projected through, or every
  visualizer would shrink by a fifth. The output curve under the live preamp
  is redrawn per step (`LiveOutputCurve`), not translated: a translation is
  wrong inside the compressed ends. The analyser gets 80 dB below the
  programme's peak on the right (`liveGraphBand.ts`, `graphLevelTickFormat`),
  as professional equalisers draw it, because the top octave of most records
  lies more than 40 dB down and a high cut drew nothing there. The graphs draw
  `graphPoints`, not the shared `points`: the plot's whole width (10 Hz to
  Nyquist), each point the power in a twelfth of an octave (three bins of the
  long window at least), divided by Blackman's noise bandwidth so a tone reads
  its own level whichever window reads it. Below the hand-over (~1.2 kHz at
  48 kHz) the shape comes from a 16384-point window and the loudness from the
  fast one over an octave, so a kick lands ~100 ms sooner than the long window
  alone. Reading each point as the bin under it made the two windows disagree
  by up to 9 dB on dense sound, drawn as a cliff at 40-80 Hz ("why these
  peaks?"); keep every window on one quantity. The pump takes its graph
  points from the drawing's reader, so one long transform runs per block of
  audio. The shared `points`
  stay 20 Hz to 20 kHz on the old 40 dB mapping, because the Studio scenes
  stretch them across their texels by position and Smart EQ's presence marks
  read them — change those only with the scenes' calibration. A scene that
  needs the plot's whole width reads `uSpectrumFull` and its eased twin
  (contract 11, `sceneSpectrumFull.ts`, Ivan 2026-12-09: "providing the full
  10 Hz to 30k spectrum for all graph modes"): the graphs' own points, 10 Hz
  to the lower of Nyquist and 30 kHz, on the scenes' 40 dB, on a fixed
  twelve-octave axis, and zero past what was measured with
  `uSpectrumFullData` saying where that is. `uSpectrum` stays byte for byte
  (`sceneSpectrumUnchanged.test.ts`), and the grid check's 14 Hz and 22 kHz
  tones reach a scene through the whole spectrum alone. The plot spans
  10 Hz to 25 kHz with the grid on and 20 Hz to 16 kHz with it off (and in
  the player's gridless decks), `graphFrequencyRange`, labelled on the 1-2-5
  series.
