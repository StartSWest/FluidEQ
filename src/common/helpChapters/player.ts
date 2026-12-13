/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type IHelpChapter } from './model';

/** The Compact player, among the start chapters (`start.ts`). */
const PLAYER_CHAPTER = {
  // The Compact player, drawn by its own parts (`help/live/playerFigures`)
  // playing the made-up queue What's New plays, so the pictures follow the
  // player and speak the reader's language (Ivan, 2026-10-26: "do the help
  // and what new"). The drawing lays the whole player out as its window
  // holds it, 480 CSS pixels wide, and each figure frames one part of it:
  // the whole player held twenty-seven numbered controls, which no layout
  // keeps readable. Each control is found by its own class on the drawing.
  id: 'player',
  group: 'start',
  figures: [
    {
      live: 'player-top',
      width: 480,
      height: 362,
      frame: '.player-title, .player-top',
      caption: 'help.player.topCaption',
      still: 'help/player-top.png',
      controls: [
        {
          target: '.player-title__mark',
          name: 'player.menu',
          text: 'help.player.menu',
        },
        {
          target: '.player-title__controls > .player-title__button:first-child',
          name: 'player.menu.alwaysOnTop',
          text: 'help.player.pin',
        },
        {
          target: '.window-mode-switch',
          name: 'player.switch.name',
          text: 'help.player.switch',
        },
        {
          target: '.player-source',
          name: 'help.player.sourceName',
          text: 'help.player.source',
        },
        {
          target: '.player-readouts',
          name: 'player.readout.level',
          text: 'help.player.level',
        },
        {
          target: '.player-hero__heart',
          name: 'library.playlist.addToFavorites',
          text: 'help.player.heart',
        },
        {
          target: '.player-dock__seek .player-range--seek',
          name: 'player.seek',
          text: 'help.player.seek',
        },
        {
          // The keys, not their row: the row runs the player's width
          // and its circle stood in the empty space beside them.
          target: '.player-dock__keys > button',
          name: 'help.player.playingName',
          text: 'help.player.playing',
        },
        {
          target: '.player-volume',
          name: 'player.volume.system',
          text: 'help.player.volume',
        },
        {
          target: '.player-dock__mode',
          name: 'help.player.orderName',
          text: 'help.player.order',
        },
        {
          target: '.player-dock__look',
          name: 'help.player.lookName',
          text: 'help.player.look',
        },
      ],
    },
    {
      live: 'player-sound',
      width: 480,
      height: 330,
      frame: '.player-sound',
      caption: 'help.player.eqCaption',
      still: 'help/player-sound.png',
      controls: [
        {
          target: '.player-sound__power',
          name: 'sidebar.systemEq',
          text: 'help.window.systemEq',
        },
        {
          // The first tab: the list lays its tabs into the head's row and
          // draws no box of its own to point at (`_miniPlayerSound.scss`).
          target: '.player-sound__tabs > .eq-layer-tabs__tab',
          name: 'eq.tabs.bands',
          text: 'help.player.tone',
        },
        {
          target: '.voicing-pick',
          name: 'dsp.presets',
          text: 'help.eq.voicing',
        },
        {
          target: '.player-sound__fold',
          name: 'player.sound.title',
          text: 'help.player.soundFold',
        },
        {
          target: '.player-bands > :first-child',
          name: 'sidebar.preamp',
          text: 'help.window.preamp',
        },
        {
          target: '.player-bands__window',
          name: 'tabs.eqMain',
          text: 'help.player.bands',
        },
        {
          target: '.quick-layouts',
          name: 'eq.quickLayouts',
          text: 'help.eq.layouts',
        },
        {
          target: '.clear-eq-trigger',
          name: 'eq.clear',
          text: 'help.eq.clear',
        },
        {
          target: '.eq-mode-trigger',
          name: 'eq.mode',
          text: 'help.player.mode',
        },
        {
          target: '.eq-auto',
          name: 'autoEq.title',
          text: 'help.eq.smart',
        },
      ],
    },
    {
      live: 'player-queue',
      width: 480,
      height: 280,
      frame: '.player-shelf, .player-foot',
      caption: 'help.player.queueCaption',
      still: 'help/player-queue.png',
      controls: [
        {
          target: '.player-shelf__tab',
          name: 'library.upNext',
          text: 'help.player.upNext',
        },
        {
          target: '.player-shelf__key:not(.player-shelf__fold)',
          name: 'player.queue.save',
          text: 'help.player.save',
        },
        {
          target: '.player-shelf__fold',
          name: 'player.queue.fold',
          text: 'help.player.queueFold',
        },
        {
          // One song, the next to play, by its cover, and a remove key a
          // row below: a target that matches several is pointed at where
          // they stand together, which for a column of rows is the gap
          // between two; and the whole row ends beside its remove key.
          target: 'li:not(.is-ahead) + li.is-ahead .player-queue__art',
          name: 'help.player.songsName',
          text: 'help.player.songs',
        },
        {
          // The song after it, so the two circles stand a row apart.
          target:
            'li:not(.is-ahead) + li.is-ahead + li.is-ahead .player-queue__remove',
          name: 'library.queue.remove',
          text: 'help.player.remove',
        },
        {
          target: '.player-foot__output',
          name: 'sidebar.output',
          text: 'help.player.output',
        },
        {
          target: '.player-foot__engine',
          name: 'help.player.engineName',
          text: 'help.player.engine',
        },
      ],
    },
    {
      // As wide as the menu's longest language: it is as wide as its row
      // of pages, which is 467px in Japanese and over 440 in Spanish,
      // Portuguese and Russian. At 420 their right side was cut off, with
      // the circles of the lines that end there left standing apart.
      live: 'player-menu',
      width: 480,
      height: 560,
      frame: '.player-menu',
      caption: 'help.player.menuCaption',
      still: 'help/player-menu.png',
      controls: [
        {
          target: '.player-menu__home',
          name: 'player.menu.fullApp',
          text: 'help.player.switch',
        },
        {
          target: '.player-menu__page:first-child',
          name: 'player.menu.openIn',
          text: 'help.player.openIn',
        },
        {
          target: '.actions-menu__sliders',
          name: 'graph.sceneTint.brightness',
          text: 'help.player.theme',
        },
        {
          // A settings row lays its parts out in the tray's grid and has
          // no box of its own (`display: contents`): its parts are found.
          target: '.actions-menu__sliders + .menu-preference > *',
          name: 'controls.title',
          text: 'help.player.sliders',
        },
        {
          target: '.actions-menu__prefs-rule + .menu-preference > *',
          name: 'player.menu.alwaysOnTop',
          text: 'help.player.pin',
        },
        {
          target: '.player-menu__fold',
          name: 'player.menu.fold',
          text: 'help.player.fold',
        },
      ],
    },
    {
      live: 'player-folded',
      width: 480,
      height: 64,
      caption: 'help.player.foldedCaption',
      still: 'help/player-folded.png',
      controls: [
        {
          target: '.player-fold__mark',
          name: 'player.unfold',
          text: 'help.player.unfold',
        },
        {
          target: '.player-fold__play',
          name: 'library.play',
          text: 'help.player.foldedPlaying',
        },
        {
          target: '.player-fold__time',
          name: 'player.clock.aria',
          text: 'help.player.clock',
        },
        {
          target: '.player-fold__seek',
          name: 'player.seek',
          text: 'help.player.seek',
        },
      ],
    },
  ],
} as const satisfies IHelpChapter;

export default PLAYER_CHAPTER;
