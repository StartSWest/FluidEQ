/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { fireEvent, renderHook } from '@testing-library/react';
import {
  createKaraokeMakerProject,
  type IKaraokeMakerNote,
} from 'common/karaoke/makerProject';
import type { IKaraokeSong } from 'common/karaoke/types';
import {
  type IMakerNoteEditingParams,
  useMakerNoteEditing,
} from 'renderer/karaoke/useMakerNoteEditing';
import { pressesOf } from '../../utils/letterPresses';

/**
 * Ctrl+C and Ctrl+V on the Karaoke Maker's notes, on every keyboard: with
 * Russian active they were `с` and `м`, letters no handler waited for.
 */

const song: IKaraokeSong = {
  id: 'song',
  title: 'Song',
  durationMs: 10_000,
  assets: [],
  lines: [],
  timingPrecision: 'none',
  pitch: { kind: 'none', reason: 'missing' },
  meta: { sourceFormat: 'plain', gapMs: 0 },
};

const note: IKaraokeMakerNote = {
  id: 'note',
  startMs: 1_000,
  endMs: 1_500,
  targetMidi: 60,
  kind: 'normal',
  source: 'manual',
};

const mount = (copiedNotes: IKaraokeMakerNote[]) => {
  const made = createKaraokeMakerProject(song);
  const calls = { setCopiedNotes: jest.fn(), commit: jest.fn() };
  const params: IMakerNoteEditingParams = {
    ...calls,
    project: { ...made, melody: { ...made.melody, notes: [note] } },
    selection: { kind: 'note', id: note.id },
    selectedNote: note,
    selectedNoteIds: new Set([note.id]),
    selectedToken: undefined,
    copiedNotes,
    setSelection: jest.fn(),
    setSelectedNoteIds: jest.fn(),
    syllableSplitDraft: undefined,
    setSyllableSplitDraft: jest.fn(),
    playhead: { read: () => 4_000, subscribe: () => () => undefined },
    effectiveDurationMs: 10_000,
    lineEntryMode: false,
    setNotice: jest.fn(),
    t: (key) => key,
  };
  renderHook(() => useMakerNoteEditing(params));
  return calls;
};

it.each([
  ['c', 'setCopiedNotes', []],
  ['v', 'commit', [note]],
] as const)(
  'answers Ctrl+%s by one key of every keyboard',
  (letter, call, copied) => {
    const calls = mount([...copied]);
    pressesOf(letter).forEach(({ layout, key, code, isIt }) => {
      calls[call].mockClear();
      fireEvent.keyDown(document.body, { key, code, ctrlKey: true });
      expect([layout, calls[call].mock.calls.length]).toEqual([
        layout,
        isIt ? 1 : 0,
      ]);
    });
  },
);
