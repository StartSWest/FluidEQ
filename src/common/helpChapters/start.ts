/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type IHelpChapter } from './model';
import PLAYER_CHAPTER from './player';
import ENGINE_CHAPTER from './engine';

/** Getting started: the first session, the window, what a PC needs and the engine. */
const START_CHAPTERS = [
  {
    id: 'start',
    group: 'start',
    // The EQ page as it opens, drawn by its own parts
    // (`help/live/eqPageFigures`) from a made-up EQ: the section pills, the
    // graph, the tab row and the bands. Each part's own controls are
    // numbered in the EQ and graph chapters.
    figures: [
      {
        live: 'eq-page',
        width: 1180,
        height: 800,
        still: 'help/eq-page.png',
        controls: [
          {
            target: '.workspace-tab-group',
            name: 'help.start.pagesName',
            text: 'help.start.pages',
          },
          {
            target: '.eq-engine-line',
            name: 'help.start.engineName',
            text: 'help.start.engine',
          },
          {
            target: '.game-mode-switch',
            name: 'dsp.latency.gameMode',
            text: 'help.eq.gameMode',
          },
          {
            target: '.latency-readout',
            name: 'dsp.latency.label',
            text: 'help.start.delay',
          },
          {
            target: '.graph-plot',
            name: 'help.start.graphName',
            text: 'help.start.graph',
          },
          {
            target: '.eq-layer-tabs__list',
            name: 'help.start.tabsName',
            text: 'help.start.tabs',
          },
          {
            target: '.bands-rail',
            name: 'help.start.bandsName',
            text: 'help.start.bands',
          },
        ],
      },
    ],
  },
  {
    // The window's frame. The title bar is drawn by its own parts
    // (`help/live/windowFigures`) and framed in two, cut at the signal:
    // whole, it is drawn too small in the guide to read a label. The drawing
    // is laid out wider than the bar ever comes to, so nothing in it wraps,
    // and each tab is found by its place in its strip. The exported guide's
    // stills are captured from this same drawing (docs/guide-captures.md).
    //
    // The rails are captures from the running window at 2560 x 1392 on
    // 2026-09-29: their boxes are the elements' own rectangles, and each
    // side column's control is its whole group, name and switch.
    id: 'window',
    group: 'start',
    figures: [
      {
        live: 'header-left',
        width: 2400,
        height: 74,
        frame: '.window-titlebar__left, .titlebar-nav',
        // Under the 8px the bar keeps between its parts below 1920px wide:
        // at 10 the right figure showed a sliver of the signal's rim.
        margin: 6,
        caption: 'help.window.headerLeftCaption',
        still: 'help/header-left.png',
        controls: [
          {
            target: '.window-titlebar__left .workspace-tab:nth-of-type(1)',
            name: 'tabs.plus',
            text: 'help.window.plus',
          },
          {
            target: '.window-titlebar__left .workspace-tab:nth-of-type(2)',
            name: 'tabs.share',
            text: 'help.window.share',
          },
          {
            target: '.window-titlebar__left .workspace-tab:nth-of-type(3)',
            name: 'mic.tab',
            text: 'help.window.mic',
          },
          {
            target: '.window-titlebar__left .workspace-tab:nth-of-type(4)',
            name: 'gaming.tab',
            text: 'help.window.gaming',
          },
          {
            target: '.window-titlebar__left .workspace-tab:nth-of-type(5)',
            name: 'tabs.eq',
            text: 'help.window.eq',
          },
          {
            // The whole signal, its Colourful switch with it.
            target: '.titlebar-nav .waveform-visualizer-shell',
            name: 'help.window.waveName',
            text: 'help.window.wave',
          },
        ],
      },
      {
        live: 'header-right',
        width: 2400,
        height: 74,
        frame: '.window-titlebar__right',
        margin: 6,
        caption: 'help.window.headerRightCaption',
        still: 'help/header-right.png',
        controls: [
          {
            target: '.window-titlebar__right .workspace-tab:nth-of-type(1)',
            name: 'tabs.dsp',
            text: 'help.window.dsp',
          },
          {
            target: '.window-titlebar__right .workspace-tab:nth-of-type(2)',
            name: 'tabs.library',
            text: 'help.window.library',
          },
          {
            target: '.window-titlebar__right .workspace-tab:nth-of-type(3)',
            name: 'tabs.karaoke',
            text: 'help.window.karaoke',
          },
          {
            target: '.window-titlebar__right .workspace-tab:nth-of-type(4)',
            name: 'tabs.media',
            text: 'help.window.media',
          },
          {
            target: '.support-pet',
            name: 'app.menu.support',
            text: 'help.window.support',
          },
          {
            target: '.actions-menu .workspace-header__tools-trigger',
            name: 'app.actions',
            text: 'help.window.actions',
          },
          {
            target: '.capture-key',
            name: 'forum.capture.key',
            text: 'help.window.camera',
          },
          {
            target: '.help-menu__trigger',
            name: 'help.menu',
            text: 'help.window.help',
          },
        ],
      },
      {
        // The rail drawn by its own widgets (`help/live/railFigures`), in a
        // column of its own width and a short window's height.
        live: 'rail-left',
        width: 132,
        height: 700,
        caption: 'help.window.railCaption',
        still: 'help/rail-left.png',
        controls: [
          {
            target: '.side-bar__power-button',
            name: 'sidebar.systemEq',
            text: 'help.window.systemEq',
          },
          {
            target: '.side-bar__preamp .knob-readout',
            name: 'sidebar.preamp',
            text: 'help.window.preamp',
          },
          {
            target: '.side-bar__preamp .switch',
            name: 'sidebar.autoPreamp',
            text: 'help.window.autoNormalize',
          },
          {
            // The switch alone: the row's label runs the rail's width, and
            // a line to it would cross the meter's.
            target: '.side-bar > .side-bar__row .switch',
            name: 'sidebar.graphView',
            text: 'help.window.responseGraph',
          },
          {
            target: '.side-bar__well',
            name: 'help.window.meterName',
            text: 'help.window.meter',
          },
        ],
      },
      {
        // Controls, the menu's page of sliders' handles and knobs, drawn by
        // its own face (`help/live/controlsFigure`).
        live: 'controls-picker',
        width: 460,
        // The app's own two handles and its knob: 458 of picker, the panel's
        // 18 of padding and edge, the drawing's 16.
        height: 492,
        frame: '.actions-menu__panel',
        margin: 8,
        caption: 'help.window.controlsCaption',
        still: 'help/controls-picker.png',
        controls: [
          {
            target: '.controls-picker__head',
            name: 'controls.title',
            text: 'help.window.controlsSample',
          },
          {
            // The tiles under the first label; the knobs' are after the size.
            target:
              '.controls-picker > .controls-picker__label:first-of-type + .controls-picker__grid',
            name: 'eq.sliders',
            text: 'help.window.controlsSliders',
          },
          {
            target: '.controls-picker__size',
            name: 'controls.size',
            text: 'help.window.controlsSize',
          },
          {
            target: '.controls-picker__size ~ .controls-picker__grid',
            name: 'controls.knobs',
            text: 'help.window.controlsKnobs',
          },
        ],
      },
    ],
  },
  PLAYER_CHAPTER,
  {
    // What a machine needs, before anything is installed on it. The only
    // chapter with no capture: a list of numbers has nothing to point at, and
    // a screenshot of the window here would be one already shown above.
    id: 'requirements',
    group: 'start',
    figures: [],
  },
  ENGINE_CHAPTER,
] as const satisfies readonly IHelpChapter[];

export default START_CHAPTERS;
