/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { TDspSection } from './sections';

/**
 * One glyph per processor, in a 20x20 box.
 *
 * Each is the picture that processor's own front panel would use: faders for
 * the equaliser, a ceiling with something pushed up against it for the
 * maximizer. Drawn rather than lettered so the rail survives being narrowed
 * to the icons alone, which is what it does once the window is too narrow to
 * carry the names.
 *
 * Two paths each, and they are not interchangeable: the frame is the dim
 * scaffolding and the accent is the part that says which processor this is.
 * The maximizer's frame is its ceiling — an arrow alone is just an arrow, and
 * the line above it is what makes it read as something pushed against a
 * limit.
 */
/**
 * A rail's row: a stage of the rack, or the Gaming Lab's headphone
 * correction (`gamingStages.ts`), which the DSP page does not list.
 */
export type TRailIcon = TDspSection | 'headset';

const GLYPHS: Record<TRailIcon, { frame: string; accent: string }> = {
  // A headset, and the correction drawn between its cups.
  headset: {
    frame:
      'M4 12 V10 A6 6 0 0 1 16 10 V12 M3 12 H6 V17 H3 Z M14 12 H17 V17 H14 Z',
    accent: 'M7.5 14.5 C8.8 12.5 10.2 16.5 12.5 14',
  },
  normalizer: {
    frame: 'M3 5 H17 M3 15 H17',
    accent: 'M5 10 H8 L10 7 L12 13 L14 10 H17',
  },
  // A ragged floor with the wanted signal standing clear of it. The frame is
  // the noise being cut down to a flat line; the accent is the one peak that
  // survives, because this stage is defined by what it LEAVES rather than by
  // what it removes.
  denoise: {
    frame: 'M2 15 L4 12.5 L6 15 L8 11.5 L10 15 L12 12 L14 15 L16 12.5 L18 15',
    accent: 'M10 15 V4 M7.5 6.5 L10 4 L12.5 6.5',
  },
  // An S, and the treble beside it turned down: the stage names itself by
  // the sound it is for, which no other icon on the rail does.
  deEsser: {
    frame: 'M16 4.5 V12.5 M13.8 10.3 L16 12.5 L18.2 10.3',
    accent:
      'M11.6 5.6 C10.6 4 8.2 3.7 6.6 4.5 C4.6 5.5 4.8 8.2 7 9.1 L9.4 10.2 ' +
      'C11.8 11.3 11.8 14.6 9.6 15.5 C7.8 16.2 5.4 15.8 4.4 14.4',
  },
  // A speech bubble, and under it the loud moments held level: the line a
  // film's voice is kept over.
  dialogue: {
    frame:
      'M4 3.5 H16 A1.5 1.5 0 0 1 17.5 5 V10 A1.5 1.5 0 0 1 16 11.5 H9 ' +
      'L6 14 V11.5 H4 A1.5 1.5 0 0 1 2.5 10 V5 A1.5 1.5 0 0 1 4 3.5 Z',
    accent: 'M6 7.5 H14 M2.5 17 H17.5',
  },
  crossfade: {
    frame: 'M2 6 H6 C9 6 11 14 14 14 H18 M2 14 H6 C9 14 11 6 14 6 H18',
    accent: 'M8 10 H12',
  },
  // A smooth tone drawn over a flat line with one handle on it: the
  // Curve is one line shaped by its dots, where the Equaliser beside it is
  // a set of faders.
  curve: {
    frame: 'M2 13 H18',
    accent: 'M2 13 C5 13 5.5 6 9 6 C12.5 6 12.5 11 15 11 C16.6 11 17.2 9 18 8',
  },
  eq: {
    frame: 'M4 3 V17 M10 3 V17 M16 3 V17',
    accent: 'M1.8 12.5 H6.2 M7.8 6.5 H12.2 M13.8 14.5 H18.2',
  },
  exciter: {
    frame: 'M2 13.5 C4.6 13.5 4.6 8 7.2 8 C9.8 8 9.8 13.5 12.4 13.5',
    accent: 'M16 3.5 V8.5 M13.5 6 H18.5',
  },
  // Two footprints, the second the accent: the step this stage brings
  // forward. Named by what a player listens for, as the De-esser's S is.
  footsteps: {
    frame:
      'M5 5.5 a2 3.2 0 1 0 4 0 a2 3.2 0 1 0 -4 0 ' +
      'M5.6 11 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0',
    accent:
      'M11 9 a2 3.2 0 1 0 4 0 a2 3.2 0 1 0 -4 0 ' +
      'M11.6 14.6 a1.4 1.4 0 1 0 2.8 0 a1.4 1.4 0 1 0 -2.8 0',
  },
  // Two cycles of the source bass, and one cycle of the octave this stage
  // makes from it. The accent is deliberately half the frequency and twice
  // the swing of the frame: that IS the divider, and it is the one picture
  // that cannot be confused with the exciter's bump directly above it.
  bassForge: {
    frame:
      'M2 10 C3 7.5 5 7.5 6 10 C7 12.5 9 12.5 10 10 ' +
      'C11 7.5 13 7.5 14 10 C15 12.5 17 12.5 18 10',
    accent: 'M2 10 C4 4 8 4 10 10 C12 16 16 16 18 10',
  },
  // A note's envelope: a hard leading edge and a decay away from it. The
  // frame is the note the stage was given, the accent is the same note with
  // its attack made steeper and its tail cut shorter — the one picture that
  // says this stage moves things in TIME, next to a neighbour that moves
  // them in pitch.
  bassPunch: {
    frame: 'M2 16 L7 6 C9.5 6 9.5 16 18 16',
    accent: 'M2 16 L7 3 C8.2 3 8.2 16 11.5 16',
  },
  // The two edges of the stereo field, and the picture pushed out to meet
  // them. A double-headed arrow rather than a pair of speakers, because the
  // dial sets how far the image spreads and not what is playing it.
  dimension: {
    frame: 'M3 4.5 V15.5 M17 4.5 V15.5',
    accent: 'M6 10 H14 M8.4 7.6 L6 10 L8.4 12.4 M11.6 7.6 L14 10 L11.6 12.4',
  },
  // A head from above between two speakers' sound: the picture of the stage
  // is the listener in the middle, which no other icon on the rail has.
  room: {
    frame: 'M10 10 m-3.6 0 a3.6 3.6 0 1 0 7.2 0 a3.6 3.6 0 1 0 -7.2 0',
    accent:
      'M4.2 6.2 A6.4 6.4 0 0 0 4.2 13.8 M15.8 6.2 A6.4 6.4 0 0 1 15.8 13.8',
  },
  // A knob from above: its body, the line it points with, and the two ends
  // of its travel.
  knobEq: {
    frame: 'M10 10 m-5.2 0 a5.2 5.2 0 1 0 10.4 0 a5.2 5.2 0 1 0 -10.4 0',
    accent: 'M10 10 L12.9 6.4 M3.4 15.6 L4.9 14.3 M16.6 15.6 L15.1 14.3',
  },
  // A transfer curve: the diagonal it starts from, bent up at the quiet end
  // and down at the loud one.
  dynamics: {
    frame: 'M3 17 L17 3',
    accent: 'M3 13 C6 11 8 10.5 10 10 C12 9.5 14 8 17 7',
  },
  maximizer: {
    frame: 'M3 4.5 H17',
    accent: 'M10 17 V8 M6.6 11.4 L10 8 L13.4 11.4',
  },
  master: {
    frame: 'M3 4.5 H17 M3 15.5 H17',
    accent: 'M6 10 H14 M11 7 L14 10 L11 13',
  },
};

interface IDspSectionIconProps {
  section: TRailIcon;
}

const DspSectionIcon = ({ section }: IDspSectionIconProps) => (
  <svg
    className={`dsp-section-icon dsp-section-icon--${section}`}
    viewBox="0 0 20 20"
    width="20"
    height="20"
    aria-hidden="true"
  >
    <path className="dsp-section-icon__frame" d={GLYPHS[section].frame} />
    <path className="dsp-section-icon__accent" d={GLYPHS[section].accent} />
  </svg>
);

export default DspSectionIcon;
