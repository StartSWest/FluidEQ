/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { Translate, TranslationKey } from 'common/i18n';
import {
  codeOfCameraKey,
  type TSceneCameraKey,
} from 'common/sceneCameraControl';
import { cameraKeyName } from '../graph/cameraKeyName';
import type {
  TCharKey,
  TCombo,
  TMouseMove,
  TNamedKey,
  THold,
} from './keyTable';

/**
 * How the table's keys are written and where they stand on the keyboard being
 * used: `mod+w` is Ctrl and W, ⌘ and W on a Mac, and the W is wherever this
 * layout types one.
 */

/** A key's place, as `KeyboardEvent.code` says it, both sides of one alike. */
export type TKeyId = string;

/** What is typed at each place of this keyboard, where Chromium can say. */
export type TKeyboardLayout = ReadonlyMap<string, string> | undefined;

export interface IKeyWriter {
  t: Translate;
  isMac: boolean;
  layout: TKeyboardLayout;
  /** The key its owner turns a 3D scene with. */
  cameraKey: TSceneCameraKey;
}

export interface ICap {
  id: TKeyId;
  text: string;
  isMouse: boolean;
}

/** One way to do something: what is held, what is pressed, and its caps. */
export interface IShownCombo {
  holds: readonly TKeyId[];
  press: TKeyId;
  caps: readonly ICap[];
}

/** The keys that are held for another, by the name both their sides share. */
export const HELD_KEYS: readonly TKeyId[] = ['Control', 'Shift', 'Alt', 'Meta'];

const NAMED: Record<TNamedKey, TKeyId> = {
  space: 'Space',
  enter: 'Enter',
  tab: 'Tab',
  escape: 'Escape',
  backspace: 'Backspace',
  delete: 'Delete',
  home: 'Home',
  end: 'End',
  pageUp: 'PageUp',
  pageDown: 'PageDown',
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  f1: 'F1',
  f10: 'F10',
};

/** The keys whose print changes with the language: Strg, Mayús, Échap. */
const WORDS: Record<TKeyId, TranslationKey> = {
  Control: 'keys.cap.ctrl',
  Shift: 'keys.cap.shift',
  Space: 'keys.cap.space',
  Enter: 'keys.cap.enter',
  Escape: 'keys.cap.escape',
  Backspace: 'keys.cap.backspace',
  Delete: 'keys.cap.delete',
  Home: 'keys.cap.home',
  End: 'keys.cap.end',
  PageUp: 'keys.cap.pageUp',
  PageDown: 'keys.cap.pageDown',
  CapsLock: 'keys.cap.capsLock',
};

/** The ones printed alike everywhere, where that is not their own name. */
const SIGNS: Record<TKeyId, string> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Meta: 'Win',
};

/** What an Apple keyboard, and every Mac menu, writes in their place. */
const MAC_SIGNS: Record<TKeyId, string> = {
  Control: '⌃',
  Shift: '⇧',
  Alt: '⌥',
  Meta: '⌘',
  Backspace: '⌫',
  Delete: '⌦',
};

/** What is printed on a key that types nothing, on this system. */
export const capText = (
  id: TKeyId,
  { t, isMac }: Pick<IKeyWriter, 't' | 'isMac'>,
): string => {
  const macSign = isMac ? MAC_SIGNS[id] : undefined;
  if (macSign !== undefined) {
    return macSign;
  }
  return id in WORDS ? t(WORDS[id]) : (SIGNS[id] ?? id);
};

/** Whether a key says a word of its own rather than what it types. */
export const saysAWord = (id: TKeyId): boolean =>
  id in WORDS || id in SIGNS || ['Tab', 'Alt', 'AltGr'].includes(id);

const MOUSE: Record<TMouseMove, TranslationKey> = {
  click: 'keys.cap.click',
  doubleClick: 'keys.cap.doubleClick',
  drag: 'keys.cap.drag',
  wheel: 'keys.cap.wheel',
};

/** The character of the keys the table names by a word. */
const CHAR_OF: Partial<Record<TCharKey, string>> = { plus: '+', minus: '-' };

/** Where a US keyboard has the characters that are not a letter's own key. */
const US_PLACE: Partial<Record<TCharKey, TKeyId>> = {
  '0': 'Digit0',
  plus: 'Equal',
  minus: 'Minus',
};

const isNamed = (key: string): key is TNamedKey => key in NAMED;
const isMouseMove = (key: string): key is TMouseMove => key in MOUSE;

/**
 * Where this keyboard types `key`: the place its layout gives it, and the
 * US one for a character it does not type unshifted, or while the layout is
 * unknown. A keyboard of another alphabet types no Latin letter at all; the
 * letters printed beside its own stand in the US places.
 */
export const placeOfChar = (key: TCharKey, layout: TKeyboardLayout): TKeyId => {
  const char = CHAR_OF[key] ?? key;
  const found = Array.from(layout ?? []).find(([, typed]) => typed === char);
  return found?.[0] ?? US_PLACE[key] ?? `Key${key.toUpperCase()}`;
};

const capOf = (id: TKeyId, writer: IKeyWriter): ICap => ({
  id,
  text: capText(id, writer),
  isMouse: false,
});

/** What each `THold` is on this keyboard. */
const HOLDS = {
  mod: (writer: IKeyWriter) => capOf(writer.isMac ? 'Meta' : 'Control', writer),
  ctrl: (writer: IKeyWriter) => capOf('Control', writer),
  shift: (writer: IKeyWriter) => capOf('Shift', writer),
  alt: (writer: IKeyWriter) => capOf('Alt', writer),
  space: (writer: IKeyWriter) => capOf('Space', writer),
  camera: (writer: IKeyWriter): ICap => {
    const { cameraKey, t, layout } = writer;
    const code = codeOfCameraKey(cameraKey);
    if (code !== undefined) {
      return {
        id: code,
        text: cameraKeyName(cameraKey, t, layout),
        isMouse: false,
      };
    }
    // Ctrl over a scene is ⌘ as well (`sceneInteraction.ts`).
    if (cameraKey === 'ctrl') {
      return capOf(writer.isMac ? 'Meta' : 'Control', writer);
    }
    return capOf(cameraKey === 'alt' ? 'Alt' : 'Shift', writer);
  },
} satisfies Record<THold | 'space', (writer: IKeyWriter) => ICap>;

const isHold = (key: string): key is keyof typeof HOLDS => key in HOLDS;
const isCharKey = (key: string): key is TCharKey =>
  !isNamed(key) && !isMouseMove(key);

const pressCap = (key: string, writer: IKeyWriter): ICap => {
  if (isNamed(key)) {
    return capOf(NAMED[key], writer);
  }
  if (isMouseMove(key)) {
    return { id: key, text: writer.t(MOUSE[key]), isMouse: true };
  }
  if (!isCharKey(key)) {
    throw new Error(`No key is called ${key}`);
  }
  // A true minus, as wide as the plus beside it.
  const text = key === 'minus' ? '−' : (CHAR_OF[key] ?? key).toUpperCase();
  return { id: placeOfChar(key, writer.layout), text, isMouse: false };
};

/** A combination of the table on this keyboard. */
export const showCombo = (combo: TCombo, writer: IKeyWriter): IShownCombo => {
  const parts = combo.split('+');
  const press = pressCap(parts[parts.length - 1], writer);
  const holds = parts
    .slice(0, -1)
    .filter(isHold)
    .map((hold) => HOLDS[hold](writer));
  return {
    holds: holds.map(({ id }) => id),
    press: press.id,
    caps: [...holds, press],
  };
};

/** Electron's names for what an accelerator holds (`common/engineKey.ts`). */
const ACCELERATOR_HOLDS: Record<string, TKeyId> = {
  Control: 'Control',
  Alt: 'Alt',
  Shift: 'Shift',
  Super: 'Meta',
};

/** The on/off key its owner picked, as main holds it: `Control+Shift+K`. */
export const showAccelerator = (
  accelerator: string,
  writer: IKeyWriter,
): IShownCombo => {
  const parts = accelerator.split('+');
  const key = parts[parts.length - 1];
  const holds = parts
    .slice(0, -1)
    .map((part) => capOf(ACCELERATOR_HOLDS[part] ?? part, writer));
  // Picked by its place on the keyboard, so that is where it is.
  let press = key;
  if (/^[A-Z]$/.test(key)) {
    press = `Key${key}`;
  } else if (/^\d$/.test(key)) {
    press = `Digit${key}`;
  }
  return {
    holds: holds.map(({ id }) => id),
    press,
    caps: [...holds, { id: press, text: key, isMouse: false }],
  };
};

/** The caps in one line, as a menu writes a key: "Ctrl K", "⌘K". */
export const comboText = (combo: IShownCombo, isMac: boolean): string =>
  combo.caps.map(({ text }) => text).join(isMac ? '' : ' ');
