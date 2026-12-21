/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type IHelpChapter } from './model';

/**
 * Four of the rack's stages with chapters of their own, in the rack's
 * order, among the DSP chapters (`dsp.ts`).
 */
const DSP_STAGE_CHAPTERS = [
  {
    id: 'deesser',
    group: 'sound',
    figures: [
      {
        live: 'dsp-deesser',
        width: 1180,
        height: 297,
        still: 'help/dsp-deesser.png',
        controls: [
          {
            target: '.dsp-de-esser-controls > .dsp-band:nth-child(1)',
            name: 'dsp.deEsser.group.find',
            text: 'dsp.deEsser.group.findHint',
          },
          {
            target: '.dsp-de-esser-controls > .dsp-band:nth-child(2)',
            name: 'dsp.deEsser.group.reduce',
            text: 'dsp.deEsser.mode.spectralHint',
          },
          {
            target: '.dsp-de-esser-controls > .dsp-band:nth-child(3)',
            name: 'dsp.deEsser.group.timing',
            text: 'dsp.deEsser.group.timingHint',
          },
          {
            target: '.dsp-de-esser-controls > .dsp-band:nth-child(4)',
            name: 'dsp.deEsser.group.where',
            text: 'dsp.deEsser.description',
          },
        ],
      },
    ],
  },
  {
    // Dialogue, drawn by its own bar and controls on the Movie profile.
    id: 'dialogue',
    group: 'sound',
    figures: [
      {
        live: 'dsp-dialogue',
        width: 1180,
        height: 420,
        still: 'help/dsp-dialogue.png',
        controls: [
          {
            target: '.dsp-dialogue-bar .dsp-eq-preset',
            name: 'dsp.eqPreset.label',
            text: 'help.dsp.dialogue',
          },
          {
            target: '.dsp-dialogue-part:nth-child(1)',
            name: 'dsp.dialogue.clarity',
            text: 'dsp.dialogue.clarityHint',
          },
          {
            target: '.dsp-dialogue-part:nth-child(2)',
            name: 'dsp.dialogue.guard',
            text: 'dsp.dialogue.guardHint',
          },
          {
            target: '.dsp-dialogue-part:nth-child(3)',
            name: 'dsp.dialogue.ai',
            text: 'dsp.dialogue.aiHint',
          },
        ],
      },
    ],
  },
  {
    // The Knob EQ, drawn by its own bar and plate (`help/live/knobEqFigure`)
    // playing Warm vinyl, its needles on the made-up music. Each range is
    // found by its place in the deck.
    id: 'knobeq',
    group: 'sound',
    figures: [
      {
        live: 'dsp-knob-eq',
        width: 1180,
        height: 398,
        still: 'help/dsp-knob-eq.png',
        controls: [
          {
            target: '.dsp-knob-eq-bar .dsp-eq-preset',
            name: 'dsp.eqPreset.label',
            text: 'help.knobeq.presets',
          },
          {
            target: '.dsp-knob-eq-bar .dsp-eq-transfer',
            name: 'dsp.eqPreset.reset',
            text: 'help.knobeq.reset',
          },
          {
            target: '.dsp-monitor-isolate',
            name: 'dsp.eq.isolate',
            text: 'help.knobeq.isolate',
          },
          {
            target: '.dsp-knob-eq__meter:last-child',
            name: 'dsp.knobEq.meters',
            text: 'help.knobeq.needles',
          },
          {
            target: '.dsp-knob-eq__deck > .dsp-knob-eq__range:nth-child(1)',
            name: 'eq.tone.bass',
            text: 'help.knobeq.bass',
          },
          {
            target: '.dsp-knob-eq__deck > .dsp-knob-eq__range:nth-child(2)',
            name: 'eq.tone.mid',
            text: 'help.knobeq.mid',
          },
          {
            target: '.dsp-knob-eq__deck > .dsp-knob-eq__range:nth-child(3)',
            name: 'eq.tone.treble',
            text: 'help.knobeq.treble',
          },
          {
            target: '.dsp-knob-eq__texture > .dsp-knob-eq__dial',
            name: 'dsp.exciter.texture',
            text: 'help.knobeq.texture',
          },
          {
            target: '.dsp-knob-eq__voices',
            name: 'dsp.knobEq.voices',
            text: 'help.knobeq.voices',
          },
        ],
      },
    ],
  },
  {
    id: 'dynamics',
    group: 'sound',
    figures: [
      {
        live: 'dsp-dynamics',
        width: 1180,
        height: 755,
        still: 'help/dsp-dynamics.png',
        controls: [
          {
            target: '.is-band-0',
            name: 'dsp.dynamics.band.low',
            text: 'dsp.dynamics.band.lowHint',
          },
          {
            target: '.is-band-1',
            name: 'dsp.dynamics.band.mid',
            text: 'dsp.dynamics.band.midHint',
          },
          {
            target: '.is-band-2',
            name: 'dsp.dynamics.band.high',
            text: 'dsp.dynamics.band.highHint',
          },
          {
            target: '.dsp-dynamics-timing',
            name: 'dsp.dynamics.timing',
            text: 'dsp.dynamics.timingHint',
          },
        ],
      },
    ],
  },
] as const satisfies readonly IHelpChapter[];

export default DSP_STAGE_CHAPTERS;
