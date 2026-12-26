/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { translate, type TranslationKey } from 'common/i18n';
import de from 'common/i18n/de';
import { boardKeys } from 'renderer/keys/boardLayout';
import {
  comboText,
  placeOfChar,
  showAccelerator,
  showCombo,
  type IKeyWriter,
} from 'renderer/keys/keyWriting';
import {
  findKeys,
  lightKeys,
  placesHere,
  rowsOfKey,
  showKeys,
  type IKeysPage,
} from 'renderer/keys/shownKeys';

const writer = (over: Partial<IKeyWriter> = {}): IKeyWriter => ({
  t: (key: TranslationKey, vars) => translate('en', key, vars),
  isMac: false,
  layout: undefined,
  cameraKey: 'ctrl',
  ...over,
});
const EQ: IKeysPage = { tab: 'eq', showsGraph: true, isStudio: false };
const placesOn = (page: IKeysPage, over: Partial<IKeyWriter> = {}) =>
  showKeys({
    writer: writer(over),
    page,
    engineKey: '',
    isPartOn: () => true,
  });
const NOTHING = new Set<string>();

describe('the page the list is opened over', () => {
  it('puts the page’s own keys first, then what works everywhere', () => {
    const ids = placesOn(EQ).map(({ id }) => id);
    expect(ids.slice(0, 3)).toEqual(['graph', 'bands', 'all']);
    expect(
      placesOn({ ...EQ, tab: 'karaoke', showsGraph: false })
        .map(({ id }) => id)
        .slice(0, 3),
    ).toEqual(['karaoke', 'maker', 'all']);
  });

  it('has the graph’s keys only where the graph is drawn', () => {
    expect(placesHere(EQ)).toEqual(['graph', 'bands']);
    expect(placesHere({ ...EQ, showsGraph: false })).toEqual(['bands']);
    expect(
      placesHere({ tab: 'library', showsGraph: true, isStudio: false }),
    ).toEqual(['graph', 'library']);
  });

  it('knows the Studio from the rest of the Plus tab', () => {
    const plus: IKeysPage = {
      tab: 'community',
      showsGraph: false,
      isStudio: false,
    };
    expect(placesHere(plus)).toEqual(['plus']);
    expect(placesHere({ ...plus, isStudio: true })).toEqual(['studio']);
    // Left open in the Studio, and another tab in front of it.
    expect(placesHere({ ...plus, tab: 'video', isStudio: true })).toEqual([]);
  });

  it('leaves out the keys of a part that is switched off', () => {
    const ids = showKeys({
      writer: writer(),
      page: EQ,
      engineKey: '',
      isPartOn: (part) => part !== 'karaoke',
    }).map(({ id }) => id);
    expect(ids).toContain('library');
    expect(ids).not.toContain('karaoke');
    expect(ids).not.toContain('maker');
  });
});

describe('how a key is written', () => {
  it('is Ctrl here and ⌘ on a Mac, except where only Ctrl is read', () => {
    const mac = writer({ isMac: true });
    expect(comboText(showCombo('mod+w', writer()), false)).toBe('Ctrl W');
    expect(comboText(showCombo('mod+w', mac), true)).toBe('⌘W');
    expect(comboText(showCombo('mod+shift+i', mac), true)).toBe('⌘⇧I');
    // The window's zoom and a band's Q read `ctrlKey` alone.
    expect(comboText(showCombo('ctrl+plus', mac), true)).toBe('⌃+');
    expect(showCombo('ctrl+0', mac).holds).toEqual(['Control']);
  });

  it('says the reader’s words for the keys', () => {
    const german = writer({ t: (key) => de[key] ?? key });
    expect(comboText(showCombo('shift+space', german), false)).toBe(
      'Umschalt Leertaste',
    );
    expect(comboText(showCombo('mod+w', german), false)).toBe('Strg W');
  });

  it('follows the key chosen for turning a scene', () => {
    expect(showCombo('camera+drag', writer()).holds).toEqual(['Control']);
    expect(
      showCombo('camera+drag', writer({ cameraKey: 'alt' })).holds,
    ).toEqual(['Alt']);
    const own = showCombo('camera+drag', writer({ cameraKey: 'code:KeyQ' }));
    expect(own.holds).toEqual(['KeyQ']);
    expect(own.caps[0].text).toBe('Q');
  });

  it('writes the on/off key its owner picked, in the row of that key', () => {
    const shown = showAccelerator('Control+Shift+F9', writer());
    expect(comboText(shown, false)).toBe('Ctrl Shift F9');
    expect(shown).toMatchObject({ holds: ['Control', 'Shift'], press: 'F9' });
    const rowOf = (engineKey: string) =>
      showKeys({ writer: writer(), page: EQ, engineKey, isPartOn: () => true })
        .flatMap(({ rows }) => rows)
        .find(({ id }) => id === 'keys.all.engine');
    expect(rowOf('')?.combos).toEqual([]);
    expect(rowOf('Alt+K')?.combos).toHaveLength(1);
  });
});

describe('the keyboard it is drawn on', () => {
  // A French one: A and Q, W and Z change places.
  const french = new Map([
    ['KeyQ', 'a'],
    ['KeyA', 'q'],
    ['KeyW', 'z'],
    ['KeyZ', 'w'],
    ['Equal', '='],
  ]);
  const russian = new Map([
    ['KeyW', 'ц'],
    ['KeyQ', 'й'],
  ]);

  it('finds a letter where this keyboard types it', () => {
    expect(placeOfChar('w', undefined)).toBe('KeyW');
    expect(placeOfChar('w', french)).toBe('KeyZ');
    // No Latin letter is typed on it: the place printed with one.
    expect(placeOfChar('w', russian)).toBe('KeyW');
    expect(placeOfChar('plus', french)).toBe('Equal');
    expect(placeOfChar('plus', new Map([['BracketRight', '+']]))).toBe(
      'BracketRight',
    );
  });

  it('prints what this keyboard types, and the Latin letter on any other', () => {
    const printed = (layout: IKeyWriter['layout'], id: string) =>
      boardKeys(writer({ layout })).find((key) => key.id === id)?.text;
    expect(printed(undefined, 'KeyW')).toBe('W');
    expect(printed(french, 'KeyW')).toBe('Z');
    expect(printed(russian, 'KeyW')).toBe('W');
    expect(printed(new Map([['Semicolon', 'ñ']]), 'Semicolon')).toBe('Ñ');
  });

  it('is whole, each key in its own place, on a PC and on a Mac', () => {
    [false, true].forEach((isMac) => {
      const keys = boardKeys(writer({ isMac }));
      const taken = keys.flatMap(({ row, column, span }) =>
        Array.from({ length: span }, (_, at) => `${row}:${column + at}`),
      );
      expect(new Set(taken).size).toBe(taken.length);
      expect(Math.max(...keys.map(({ column, span }) => column + span))).toBe(
        67,
      );
      expect(new Set(keys.map(({ key }) => key)).size).toBe(keys.length);
    });
  });

  it('has every key the table speaks of', () => {
    const ids = new Set(boardKeys(writer()).map(({ id }) => id));
    const asked = placesOn(EQ).flatMap(({ rows }) =>
      rows.flatMap(({ combos }) =>
        combos.flatMap(({ caps }) =>
          caps.filter(({ isMouse }) => !isMouse).map(({ id }) => id),
        ),
      ),
    );
    expect(asked.filter((id) => !ids.has(id))).toEqual([]);
  });
});

describe('what is asked of it', () => {
  const places = placesOn(EQ);
  const saysOf = (id: string, held: readonly string[] = [], from = EQ) =>
    rowsOfKey(placesOn(from), placesOn(from)[0].id, id, new Set(held)).map(
      (row) => row.id,
    );

  it('answers a key with what is held, the chosen place first', () => {
    expect(saysOf('KeyG', ['Control'])).toEqual([
      'keys.graph.grid',
      'keys.studio.grid',
      'keys.amp.grid',
    ]);
    expect(saysOf('Space')[0]).toBe('keys.graph.next');
    expect(
      saysOf('Space', [], { ...EQ, tab: 'karaoke', showsGraph: false })[0],
    ).toBe('keys.karaoke.play');
    expect(saysOf('KeyQ', ['Control'])).toEqual([]);
  });

  it('says what a key takes part in when it does nothing alone', () => {
    expect(saysOf('KeyG')).toContain('keys.graph.grid');
    expect(saysOf('F1')).toEqual(['keys.all.guide']);
  });

  const found = (query: string) =>
    findKeys(places, query).flatMap(({ rows }) => rows.map(({ id }) => id));

  it('finds a whole combination alone, and what starts so until it is one', () => {
    ['ctrl+w', 'ctrl w', 'Ctrl + W', 'ctrlw'].forEach((asked) => {
      expect(found(asked)).toEqual(['keys.graph.contents']);
    });
    // Ctrl+Wheel starts the same way, and is found by going on.
    expect(found('ctrl+wh')).toContain('keys.graph.zoom');
    expect(found('ctrl+wh')).not.toContain('keys.graph.contents');
    expect(found('ctrl+wheel')).toContain('keys.graph.zoom');
    expect(found('ctrl')).toEqual(
      expect.arrayContaining(['keys.graph.contents', 'keys.graph.zoom']),
    );
    // A key alone is a word: what it does by itself, and with another held.
    expect(found('space')).toEqual(
      expect.arrayContaining(['keys.graph.next', 'keys.graph.previous']),
    );
  });

  it('finds by words, and without accents', () => {
    expect(found('grid')).toContain('keys.graph.grid');
    expect(found('  ')).toHaveLength(found('').length);
    expect(found('nothing says this')).toEqual([]);
    const spanish = showKeys({
      writer: writer({
        t: (key) => (key === 'keys.graph.grid' ? 'Cuadrícula' : key),
      }),
      page: EQ,
      engineKey: '',
      isPartOn: () => true,
    });
    expect(findKeys(spanish, 'cuadricula')[0].rows[0].id).toBe(
      'keys.graph.grid',
    );
  });

  it('lights what works alone apart from what needs another key', () => {
    const combos = places[0].rows.flatMap((row) => row.combos);
    const alone = lightKeys(combos, NOTHING);
    expect(alone.lit.has('Space')).toBe(true);
    expect(alone.lit.has('KeyW')).toBe(false);
    expect(alone.joined.has('KeyW')).toBe(true);
    expect(alone.joined.has('Control')).toBe(true);
    // A double click is made with the left button.
    expect(alone.lit.has('click')).toBe(true);
    const held = lightKeys(combos, new Set(['Control']));
    expect(held.lit.has('KeyW')).toBe(true);
    expect(held.lit.has('Control')).toBe(true);
    expect(held.joined.size).toBe(0);
  });
});
