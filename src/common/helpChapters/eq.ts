/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type IHelpChapter } from './model';

/** The EQ page itself, the first of the sound chapters (`sound.ts`): its tab row, the bands, a band's popover and menu, and the Preset and Tone tabs. */
const EQ_CHAPTER = {
  id: 'eq',
  group: 'sound',
  // Your EQ drawn by the page's own parts (`help/live/eqPageFigures`) from
  // a made-up EQ, framed in two: the tab row with its tools, and the bands.
  // Then the band popover on the fifth band's slider, as Shift holds it,
  // and a band's right-click menu.
  figures: [
    {
      live: 'eq-tab-row',
      width: 1180,
      height: 40,
      frame: '.eq-layer-tabs',
      margin: 6,
      caption: 'help.eq.rowCaption',
      still: 'help/eq-tab-row.png',
      controls: [
        {
          target: '.eq-layer-tabs__tab:nth-of-type(1)',
          name: 'eq.tabs.bands',
          text: 'help.eq.tabBands',
        },
        {
          target: '.eq-layer-tabs__tab:nth-of-type(2)',
          name: 'eq.tabs.preset',
          text: 'help.eq.tabPreset',
        },
        {
          target: '.eq-layer-tabs__tab:nth-of-type(3)',
          name: 'eq.tone',
          text: 'help.eq.tabTone',
        },
        {
          target: '.quick-layouts',
          name: 'eq.quickLayouts',
          text: 'help.eq.layouts',
        },
        {
          target: '.eq-toolbar__add',
          name: 'eq.addBandAria',
          text: 'help.eq.add',
        },
        {
          target: '.clear-eq-trigger',
          name: 'eq.clear',
          text: 'help.eq.clear',
        },
        {
          target: '.eq-load-trigger',
          name: 'eq.tools.loadEq',
          text: 'help.eq.loadEq',
        },
        {
          target: '.eq-save-trigger',
          name: 'eq.tools.saveEq',
          text: 'help.eq.saveEq',
        },
        {
          target: '.active-layers__picker',
          name: 'graph.curves',
          text: 'help.eq.layers',
        },
        {
          target: '.eq-mode-trigger',
          name: 'eq.mode',
          text: 'help.eq.mode',
        },
        {
          target: '.eq-auto',
          name: 'autoEq.title',
          text: 'help.eq.smart',
        },
      ],
    },
    {
      live: 'eq-bands',
      width: 1180,
      height: 330,
      frame: '.workspace-tab-panel__scroll',
      caption: 'help.eq.bandsCaption',
      still: 'help/eq-bands.png',
      controls: [
        {
          // The fourth band's whole column: its caption, slider and gain.
          target: '.bandWrapper:nth-child(4) .range',
          name: 'help.eq.bandName',
          text: 'help.eq.band',
        },
        {
          target: '.bandWrapper:nth-child(7) .band-frequency-caption',
          name: 'eq.frequency',
          text: 'help.eq.caption',
        },
        {
          target: '.bandWrapper:nth-child(9) .band-gain-caption',
          name: 'eq.gain',
          text: 'help.eq.gainCaption',
        },
        {
          target: '.eq-scale__mark.is-zero',
          name: 'help.eq.scaleName',
          text: 'help.eq.scale',
        },
      ],
    },
    {
      live: 'eq-band-popover',
      width: 1180,
      height: 380,
      frame:
        '.eq-flat-editor--popover, .bandWrapper:nth-child(4), .bandWrapper:nth-child(7)',
      margin: 10,
      caption: 'help.eq.bandCaption',
      still: 'help/eq-band-popover.png',
      controls: [
        {
          target: '.eq-band-popover__step:first-child',
          name: 'help.eq.stepName',
          text: 'help.eq.step',
          keys: 'Shift+Tab',
        },
        {
          target: '.eq-band-popover__filter',
          name: 'eq.filter',
          text: 'help.eq.filter',
        },
        {
          target: '.eq-band-popover__close',
          name: 'eq.popover.close',
          text: 'help.eq.close',
          keys: 'Esc',
        },
        {
          target: '.eq-flat-editor__control--frequency .knob',
          name: 'eq.frequency',
          text: 'help.eq.frequency',
        },
        {
          target: '.eq-flat-editor__control--gain .knob',
          name: 'eq.gain',
          text: 'help.eq.gain',
        },
        {
          target: '.eq-flat-editor__control--quality .knob',
          name: 'eq.quality',
          text: 'help.eq.q',
        },
        {
          target: '.eq-flat-editor__control--active .switch',
          name: 'eq.active',
          text: 'help.eq.disable',
        },
        {
          target: '.eq-flat-editor__delete',
          name: 'eq.delete',
          text: 'help.eq.delete',
        },
      ],
    },
    {
      live: 'eq-band-menu',
      width: 240,
      height: 330,
      frame: '.band-menu',
      margin: 8,
      caption: 'help.eq.menuCaption',
      still: 'help/eq-band-menu.png',
      controls: [
        {
          target: '.band-menu > button:nth-of-type(1)',
          name: 'eq.menu.reset',
          text: 'help.eq.reset',
        },
        {
          target: '.band-menu > button:nth-of-type(2)',
          name: 'eq.menu.disable',
          text: 'help.eq.disable',
        },
        {
          target: '.band-menu > button:nth-of-type(3)',
          name: 'eq.delete',
          text: 'help.eq.menuDelete',
        },
        {
          target: '.band-menu > button:nth-of-type(5)',
          name: 'eq.channels.split',
          text: 'help.eq.ears',
        },
        {
          target: '.band-menu > button:nth-of-type(6)',
          name: 'eq.menu.addLeft',
          text: 'help.eq.addLeft',
        },
        {
          target: '.band-menu > button:nth-of-type(7)',
          name: 'eq.menu.addRight',
          text: 'help.eq.addRight',
        },
      ],
    },
    {
      // The Preset tab on Genres, Rock playing, drawn by its own cards,
      // rail and notes (`help/live/eqLayerFigures`).
      live: 'eq-preset-tab',
      width: 1180,
      height: 560,
      caption: 'help.eq.presetCaption',
      still: 'help/eq-preset-tab.png',
      controls: [
        {
          target: '.eq-preset-tab__groups > .eq-preset-tab__group',
          name: 'eq.preset.groups',
          text: 'help.eq.presetGroups',
        },
        {
          target: '.people-rail',
          name: 'presetCommunity.fromPeople',
          text: 'help.eq.presetPeople',
        },
        {
          target: '.eq-preset-tab__grid > :nth-child(2)',
          name: 'help.eq.presetTileName',
          text: 'help.eq.presetTile',
        },
        {
          target: '.eq-preset-tab__detail',
          name: 'help.eq.presetNotesName',
          text: 'help.eq.presetNotes',
        },
        {
          target: '.eq-preset-search',
          name: 'eq.preset.search',
          text: 'help.eq.presetSearch',
        },
        {
          target: '.own-preset-new-tool',
          name: 'eq.own.new',
          text: 'help.eq.presetNew',
        },
      ],
    },
    {
      // The Tone tab, with a Tone somebody has set: its dials are the
      // page's own (`EqToneTab`), and the hints under the cuts and Tilt
      // are the ones the dials themselves carry.
      live: 'eq-tone-tab',
      width: 1180,
      height: 320,
      caption: 'help.eq.toneCaption',
      still: 'help/eq-tone-tab.png',
      controls: [
        {
          target: '.eq-flat-editor--tone > :first-child',
          name: 'eq.tone.lowCut',
          text: 'eq.tone.lowCutHint',
        },
        {
          target:
            '.eq-flat-editor--tone > :nth-child(2), .eq-flat-editor--tone > :nth-child(3), .eq-flat-editor--tone > :nth-child(4)',
          name: 'help.eq.toneDialsName',
          text: 'help.eq.toneDials',
        },
        {
          // The whole column, its name included: a line to the dial alone
          // ran through Tilt's name over it.
          target: '.eq-flat-editor--tone > :nth-child(5)',
          name: 'eq.tone.tilt',
          text: 'eq.tone.tiltHint',
        },
        {
          target: '.eq-flat-editor--tone > :last-child',
          name: 'eq.tone.highCut',
          text: 'eq.tone.highCutHint',
        },
        {
          target: '.eq-tone-tab__note',
          name: 'help.eq.toneLineName',
          text: 'eq.tone.note',
        },
        {
          target: '.eq-layer-tabs__tools .active-layers__picker',
          name: 'graph.curves',
          text: 'help.eq.toneCurves',
        },
        {
          target: '.eq-tone-reset',
          name: 'eq.tone.reset',
          text: 'help.eq.toneReset',
        },
      ],
    },
  ],
} as const satisfies IHelpChapter;

export default EQ_CHAPTER;
