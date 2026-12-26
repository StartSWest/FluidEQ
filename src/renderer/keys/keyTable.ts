/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from 'common/i18n';
import type { TFeature } from 'common/features';

/**
 * Every key FluidEQ answers, and where (Ivan, 2026-12-25: "we need to show a
 * legend somewhere about all keys the app uses"). One table: the list of keys
 * draws it, and whatever names a key beside a control reads it from here, so
 * two places never say two different keys.
 *
 * A key is here only where something answers it: `keyTable.test.ts` holds
 * each row to the file that does, and fails when a file under `src/renderer`
 * answers a letter, or reads Ctrl, that nothing here speaks of.
 */

/**
 * What is held while the key is pressed.
 *
 * - `mod`: Ctrl, and ⌘ on a Mac: the handler reads `ctrlKey || metaKey`.
 * - `ctrl`: Ctrl on a Mac as well: the handler reads `ctrlKey` alone.
 * - `camera`: the key its owner chose for turning a 3D scene.
 */
export type THold = 'mod' | 'ctrl' | 'shift' | 'alt' | 'camera';

/**
 * Keys read by the character they type, wherever this keyboard has it; a
 * letter by its US place where the keyboard types another alphabet
 * (`utils/shortcutLetter.ts`).
 */
export type TCharKey =
  | 'a'
  | 'c'
  | 'd'
  | 'f'
  | 'g'
  | 'i'
  | 'j'
  | 'k'
  | 'l'
  | 's'
  | 'v'
  | 'w'
  | 'y'
  | 'z'
  | '0'
  | 'plus'
  | 'minus';

/** Keys read by their name, the same place on every keyboard. */
export type TNamedKey =
  | 'space'
  | 'enter'
  | 'tab'
  | 'escape'
  | 'backspace'
  | 'delete'
  | 'home'
  | 'end'
  | 'pageUp'
  | 'pageDown'
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'f1'
  | 'f10';

/** What the mouse does while the keys are held. */
export type TMouseMove = 'click' | 'doubleClick' | 'drag' | 'wheel';

export type TPress = TCharKey | TNamedKey | TMouseMove;

/** Held first and pressed last, as it is read: `mod+shift+i`. */
export type TCombo =
  | TPress
  | `${THold}+${TPress}`
  | `mod+shift+${TPress}`
  // The Studio's hand: Space held, and the scene moves with the mouse.
  | 'space+drag';

export interface IKeyRow {
  /** What it does. Also the row's own name: no two rows share it. */
  say: TranslationKey;
  /** Any of these does it, or each its own direction, in the order said. */
  combos: readonly TCombo[];
}

export type TKeyPlaceId =
  | 'graph'
  | 'bands'
  | 'all'
  | 'dials'
  | 'room'
  | 'library'
  | 'karaoke'
  | 'maker'
  | 'studio'
  | 'amp'
  | 'plus';

export interface IKeyPlace {
  id: TKeyPlaceId;
  name: TranslationKey;
  rows: readonly IKeyRow[];
  /** The part it belongs to: switched off, its keys do nothing. */
  part?: TFeature;
}

/**
 * The row of the on/off key (`common/engineKey.ts`), which its owner picks:
 * there is none until they do, so what it is comes from main.
 */
export const ENGINE_KEY_ROW: TranslationKey = 'keys.all.engine';

export const KEY_PLACES: readonly IKeyPlace[] = [
  {
    id: 'graph',
    name: 'keys.place.graph',
    rows: [
      { say: 'keys.graph.contents', combos: ['mod+w'] },
      { say: 'keys.graph.contentsBack', combos: ['mod+s'] },
      { say: 'keys.graph.next', combos: ['space'] },
      { say: 'keys.graph.previous', combos: ['mod+space', 'shift+space'] },
      { say: 'keys.graph.fullscreen', combos: ['mod+f', 'doubleClick'] },
      { say: 'keys.graph.grid', combos: ['mod+g'] },
      { say: 'keys.graph.direction', combos: ['mod+i'] },
      { say: 'keys.graph.turn', combos: ['camera+drag'] },
      { say: 'keys.graph.zoom', combos: ['camera+wheel'] },
    ],
  },
  {
    id: 'bands',
    name: 'keys.place.bands',
    rows: [
      { say: 'keys.bands.all', combos: ['mod+a'] },
      { say: 'keys.bands.toggle', combos: ['mod+click'] },
      { say: 'keys.bands.box', combos: ['shift+drag', 'mod+drag'] },
      { say: 'keys.bands.gain', combos: ['up', 'down'] },
      { say: 'keys.bands.quality', combos: ['ctrl+wheel'] },
      { say: 'keys.bands.bell', combos: ['mod+drag'] },
      { say: 'keys.bands.zero', combos: ['mod+click'] },
      { say: 'keys.bands.settings', combos: ['shift+click'] },
      { say: 'keys.bands.step', combos: ['tab', 'shift+tab'] },
      { say: 'keys.bands.none', combos: ['escape'] },
    ],
  },
  {
    id: 'all',
    name: 'keys.place.all',
    rows: [
      { say: 'keys.all.list', combos: ['mod+k'] },
      { say: 'keys.all.guide', combos: ['f1'] },
      { say: 'keys.all.close', combos: ['escape'] },
      { say: 'keys.all.zoom', combos: ['ctrl+plus', 'ctrl+minus'] },
      { say: 'keys.all.zoomReset', combos: ['ctrl+0'] },
      { say: 'keys.all.menu', combos: ['up', 'down'] },
      { say: ENGINE_KEY_ROW, combos: [] },
      { say: 'keys.all.reading', combos: ['ctrl+wheel'] },
      { say: 'keys.all.barStyle', combos: ['mod+click'] },
      { say: 'keys.all.favourite', combos: ['mod+d'] },
    ],
  },
  {
    id: 'dials',
    name: 'keys.place.dials',
    rows: [
      { say: 'keys.dials.step', combos: ['up', 'down', 'wheel'] },
      { say: 'keys.dials.ten', combos: ['pageUp', 'pageDown'] },
      { say: 'keys.dials.ends', combos: ['home', 'end'] },
      { say: 'keys.dials.fine', combos: ['shift+drag', 'shift+wheel'] },
      { say: 'keys.dials.home', combos: ['mod+click', 'doubleClick'] },
    ],
  },
  {
    id: 'room',
    name: 'keys.place.room',
    part: 'dsp',
    rows: [
      { say: 'keys.room.pick', combos: ['up', 'down'] },
      { say: 'keys.room.pair', combos: ['left', 'right'] },
      { say: 'keys.room.alone', combos: ['shift+left', 'shift+right'] },
    ],
  },
  {
    id: 'library',
    name: 'tabs.library',
    part: 'library',
    rows: [
      { say: 'keys.library.play', combos: ['enter'] },
      { say: 'keys.library.toggle', combos: ['mod+click'] },
      { say: 'keys.library.range', combos: ['shift+click'] },
      { say: 'keys.library.edit', combos: ['mod+i'] },
      { say: 'keys.library.fix', combos: ['mod+shift+i'] },
      { say: 'keys.library.menu', combos: ['shift+f10'] },
      { say: 'keys.library.covers', combos: ['left', 'right'] },
      { say: 'keys.library.folder', combos: ['right', 'left'] },
      { say: 'keys.library.cell', combos: ['enter', 'shift+enter'] },
      { say: 'keys.library.copyAbove', combos: ['mod+d'] },
      { say: 'keys.library.save', combos: ['mod+s'] },
      { say: 'keys.library.song', combos: ['alt+up', 'alt+down'] },
      { say: 'keys.library.seek', combos: ['left', 'right'] },
      { say: 'keys.library.seekFar', combos: ['ctrl+left', 'ctrl+right'] },
    ],
  },
  {
    id: 'karaoke',
    name: 'tabs.karaoke',
    part: 'karaoke',
    rows: [
      { say: 'keys.karaoke.play', combos: ['space'] },
      { say: 'keys.karaoke.seek', combos: ['left', 'right'] },
      { say: 'keys.karaoke.start', combos: ['home'] },
      { say: 'keys.karaoke.line', combos: ['up', 'down'] },
      { say: 'keys.karaoke.sing', combos: ['enter'] },
    ],
  },
  {
    id: 'maker',
    name: 'karaoke.maker.dialog',
    part: 'karaoke',
    rows: [
      { say: 'keys.maker.play', combos: ['space'] },
      { say: 'keys.maker.line', combos: ['up', 'down'] },
      { say: 'keys.maker.copy', combos: ['mod+c', 'mod+v'] },
      { say: 'keys.maker.delete', combos: ['delete'] },
      { say: 'keys.maker.attach', combos: ['mod+drag'] },
      { say: 'keys.maker.zoomTime', combos: ['mod+wheel'] },
      { say: 'keys.maker.pitch', combos: ['shift+wheel'] },
      { say: 'keys.maker.zoomPitch', combos: ['mod+shift+wheel'] },
      { say: 'keys.maker.markLine', combos: ['enter'] },
      { say: 'keys.maker.markWord', combos: ['tab'] },
      { say: 'keys.maker.markSeek', combos: ['left', 'right'] },
      { say: 'keys.maker.markUndo', combos: ['backspace'] },
    ],
  },
  {
    id: 'studio',
    name: 'studio.title',
    rows: [
      { say: 'keys.studio.grid', combos: ['mod+g'] },
      { say: 'keys.studio.pane', combos: ['mod+j'] },
      { say: 'keys.studio.chat', combos: ['mod+l'] },
      { say: 'keys.studio.zoom', combos: ['mod+wheel'] },
      { say: 'keys.studio.move', combos: ['space+drag'] },
      { say: 'keys.studio.save', combos: ['mod+s'] },
      { say: 'keys.studio.undo', combos: ['mod+z', 'mod+y'] },
      { say: 'keys.studio.send', combos: ['enter'] },
      { say: 'keys.studio.newLine', combos: ['shift+enter'] },
      { say: 'keys.studio.textSize', combos: ['ctrl+wheel'] },
      { say: 'keys.studio.picture', combos: ['left', 'right'] },
      { say: 'keys.studio.pictureZoom', combos: ['plus', 'minus', '0'] },
      { say: 'keys.studio.pictureCopy', combos: ['mod+c'] },
      { say: 'keys.studio.sketchUndo', combos: ['mod+z'] },
    ],
  },
  {
    id: 'amp',
    name: 'player.switch.name',
    rows: [
      { say: 'keys.amp.grid', combos: ['mod+g'] },
      { say: 'keys.amp.home', combos: ['mod+click'] },
    ],
  },
  {
    id: 'plus',
    name: 'keys.place.plus',
    rows: [
      { say: 'keys.plus.scene', combos: ['left', 'right'] },
      { say: 'keys.plus.look', combos: ['left', 'right'] },
      { say: 'keys.plus.send', combos: ['mod+enter'] },
    ],
  },
];
