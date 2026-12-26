/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from 'react';
import shortcutLetter from '../utils/shortcutLetter';
import { HELD_KEYS, type TKeyId } from './keyWriting';
import { readEveryKey } from './keysListKeys';
import type { TKeyPlaceId } from './keyTable';
import {
  findKeys,
  keysOfRows,
  lightKeys,
  rowsOfKey,
  type IBoardLight,
  type IShownPlace,
  type IShownRow,
} from './shownKeys';

/** What the list points out: a row under the pointer, or a key's answer. */
export interface ITold {
  rows: readonly IShownRow[];
  /** A key asked: the first of the rows is brought into sight. */
  isAsked: boolean;
}

const NOTHING_TOLD: ITold = { rows: [], isAsked: false };
const NOTHING_HELD: ReadonlySet<TKeyId> = new Set();

const heldOf = (event: KeyboardEvent): ReadonlySet<TKeyId> =>
  new Set([
    ...(event.ctrlKey ? ['Control'] : []),
    ...(event.shiftKey ? ['Shift'] : []),
    ...(event.altKey ? ['Alt'] : []),
    ...(event.metaKey ? ['Meta'] : []),
  ]);

const sameHeld = (some: ReadonlySet<TKeyId>, others: ReadonlySet<TKeyId>) =>
  some.size === others.size && [...some].every((id) => others.has(id));

const HOLDING = ['Control', 'Shift', 'Alt', 'AltGraph', 'Meta'];

const MOVES_IN_FIELD = [
  'Backspace',
  'Delete',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
];
/** The keys that edit a text with Ctrl or ⌘ held. */
const EDITS = ['a', 'c', 'v', 'x', 'y', 'z'];

interface IUseKeysList {
  places: readonly IShownPlace[];
  field: RefObject<HTMLInputElement | null>;
  dialog: RefObject<HTMLDialogElement | null>;
  onClose: () => void;
}

/**
 * What the list of keys is showing: the words searched, the place chosen,
 * the keys held and the key asked about. The keyboard is read here whole
 * while the list is up (`readEveryKey`).
 */
const useKeysList = ({ places, field, dialog, onClose }: IUseKeysList) => {
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<TKeyPlaceId>(places[0].id);
  // Held on the real keyboard; and pressed on the drawn one, where a press
  // holds a key until the next.
  const [pressed, setPressed] = useState(NOTHING_HELD);
  const [latched, setLatched] = useState(NOTHING_HELD);
  const [told, setTold] = useState(NOTHING_TOLD);

  const isSearching = query.trim() !== '';
  const found = useMemo(() => findKeys(places, query), [places, query]);
  // A capital letter typed in the search is not a question about Shift.
  const held = useMemo<ReadonlySet<TKeyId>>(
    () => (isSearching ? NOTHING_HELD : new Set([...pressed, ...latched])),
    [isSearching, pressed, latched],
  );

  const light = useMemo<IBoardLight>(() => {
    if (isSearching) {
      return {
        lit: keysOfRows(found.flatMap(({ rows }) => rows)),
        joined: NOTHING_HELD,
      };
    }
    // Chosen, a place of this page stands for the whole page.
    const isHere = places.some((place) => place.id === chosen && place.isHere);
    return lightKeys(
      places
        .filter(
          (place) =>
            place.id === 'all' ||
            place.id === chosen ||
            (isHere && place.isHere),
        )
        .flatMap(({ rows }) => rows.flatMap(({ combos }) => combos)),
      held,
    );
  }, [isSearching, found, places, chosen, held]);

  /** Points out what a key does; false when it does nothing. */
  const ask = (id: TKeyId, holding: ReadonlySet<TKeyId>): boolean => {
    const rows = rowsOfKey(places, chosen, id, holding);
    setTold({ rows, isAsked: true });
    if (rows.length > 0) {
      setQuery('');
    }
    return rows.length > 0;
  };

  const search = (words: string) => {
    setQuery(words);
    setTold(NOTHING_TOLD);
  };

  const pressOnBoard = (id: TKeyId) => {
    if (!HELD_KEYS.includes(id)) {
      ask(id, held);
      return;
    }
    const next = new Set(latched);
    if (!next.delete(id)) {
      next.add(id);
    }
    setLatched(next);
    search('');
  };

  const choose = (id: TKeyPlaceId) => {
    setChosen(id);
    setLatched(NOTHING_HELD);
    search('');
  };

  /** The pointer over a row, or off the list: a key's answer stays then. */
  const pointAt = (row: IShownRow | undefined) =>
    setTold((now) => {
      if (!row) {
        return now.isAsked ? now : NOTHING_TOLD;
      }
      return !now.isAsked && now.rows[0] === row
        ? now
        : { rows: [row], isAsked: false };
    });

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const holding = heldOf(event);
    // Said by the held key itself, down or up. The list opens on Ctrl+K with
    // Ctrl still down, and read off the K it came up showing Ctrl's keys.
    if (HOLDING.includes(event.key)) {
      if (!sameHeld(holding, pressed)) {
        setPressed(holding);
        if (!isSearching) {
          setTold(NOTHING_TOLD);
        }
      }
      return;
    }
    // Tab walks the dialog as it walks any other.
    if (event.type === 'keyup' || event.key === 'Tab') {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (query === '') {
        onClose();
      } else {
        search('');
      }
      return;
    }
    const isInField = event.target === field.current;
    const isAlone = !event.ctrlKey && !event.altKey && !event.metaKey;
    // The field writes, a button is pressed with Enter and Space, and the
    // list scrolls: a key by itself is a question only where it is not one
    // of theirs.
    const isTheirs = isInField
      ? event.key.length === 1 || MOVES_IN_FIELD.includes(event.key)
      : event.target !== dialog.current && !/^F\d+$/.test(event.key);
    const letter = shortcutLetter(event);
    const isEdit =
      isInField &&
      query !== '' &&
      letter !== undefined &&
      EDITS.includes(letter);
    if ((isAlone && isTheirs) || (!isAlone && isEdit)) {
      return;
    }
    const id = event.code === 'NumpadEnter' ? 'Enter' : event.code;
    if (ask(id, new Set([...holding, ...latched]))) {
      event.preventDefault();
    }
  });

  useEffect(() => {
    const letGo = () => setPressed(NOTHING_HELD);
    const stopReading = readEveryKey((event) => onKey(event));
    // A key let go in another window says nothing here.
    window.addEventListener('blur', letGo);
    return () => {
      window.removeEventListener('blur', letGo);
      stopReading();
    };
  }, []);

  return {
    query,
    search,
    isSearching,
    found,
    chosen,
    choose,
    held,
    light,
    told,
    pointAt,
    pressOnBoard,
  };
};

export default useKeysList;
