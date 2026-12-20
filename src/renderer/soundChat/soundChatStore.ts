/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { TSoundKeepFor } from './soundKeepFor';
import type {
  ISoundProgress,
  TSoundAnswer,
  TSoundAsk,
  TSoundKept,
} from '../../common/soundChat/soundChat';
import {
  samePin,
  withPin,
  type ISoundPin,
} from '../../common/soundChat/soundPins';
import { SOUND_CHAT_KEY } from '../../common/soundChat/soundChat';
import {
  isSoundChatKey,
  soundChatKeyOf,
  soundRecordOfPin,
  type ISoundOutputTurn,
} from '../../common/soundChat/soundChatKeys';
import { readStored, writeStored } from '../utils/graphStorage';

/**
 * What the window knows of the sound chat besides its conversation, which
 * is the Studio chat's store: whether its pane is in the sound panel, the
 * draft playing and which side of Before / Draft is being heard. How far a
 * measurement has got is a store of its own (`soundProgressStore.ts`): it
 * changes every painted frame, and every reader of this one would render
 * with it.
 */

/**
 * A tuning the pane has a tab for (`soundChatKeys.ts`): the general one,
 * and one per record the member asked to tune, named by its pin.
 */
export interface ISoundTuningTab {
  key: string;
  /** The record, as it was pinned; none for the general tuning. */
  pin?: ISoundPin;
}

/** A record the pane was asked for, and whether its chat is to work again. */
export interface ISoundAsked {
  pin: ISoundPin;
  /** A conversation the record already had is set to work again too. */
  again: boolean;
}

/**
 * What the member hears while a draft is kept: the draft, the sound from
 * before the chat, or neither - another record's own sound, or a preset
 * picked from a list. Told from "before" by what plays, not by the draft
 * having stopped: an album with a sound of its own put that on, and the line
 * said "Hearing your sound from before" over it (Ivan, 2026-12-19).
 */
export type TSoundHearing = 'draft' | 'before' | 'other';

interface ISoundChatState {
  /** The chat's pane is out: beside the DSP page, and beside the Library
   * (`SoundChatColumn.tsx`). */
  open: boolean;
  /** What a draft or a Bring back left playing; none before the first draft. */
  kept?: TSoundKept;
  /** What the member is hearing, while a draft is kept. */
  hearing: TSoundHearing;
  /** The name the last draft was saved under, until the next draft. */
  savedAs?: string;
  /** The record it was kept for, where it was kept for one (`soundKeep.ts`). */
  savedFor?: TSoundKeepFor;
  /**
   * Kept for a record whose part of Auto EQ is switched off: it does not
   * play until that part is on, and the line offers the switch.
   */
  savedPartOff?: 'songs' | 'albums';
  /**
   * The record the draft playing was made for, where its maker knows it:
   * Smart EQ's run is for one song or one album, whatever the chat's box
   * has pinned. Without it the chat's own pins say (`soundKeepTarget`).
   */
  keepFor?: TSoundKeepFor;
  /**
   * Asked for with this reference - from another page, or the DSP bar's key
   * while something plays: the chat follows the record
   * (`soundChatResume.ts`).
   */
  asked?: ISoundAsked;
  /** The references pinned to the message being written. */
  pins: readonly ISoundPin[];
  /** The tuning the pane shows, by its chat key. */
  front: string;
  /** Every tuning with a tab, the general one first. */
  tabs: readonly ISoundTuningTab[];
  /** Who has the output, and who waits for it (`outputLock.ts`). */
  output: ISoundOutputTurn;
}

/** Where the tabs are kept across a reload of the window. */
const TABS_KEY = 'fluideq.soundChat.tabs';
/**
 * The most record tabs kept: past it the oldest idle one goes, its
 * conversation kept in its own Past chats.
 */
export const SOUND_TABS_MOST = 8;

const GENERAL_TAB: ISoundTuningTab = { key: SOUND_CHAT_KEY };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The tabs a window before this one kept, each checked as it is read. */
const storedTabs = (): ISoundTuningTab[] => {
  let raw: unknown;
  try {
    raw = JSON.parse(readStored(TABS_KEY) ?? '[]');
  } catch {
    // Nothing kept, or not ours: the general tab alone.
    raw = [];
  }
  const kept = Array.isArray(raw) ? raw : [];
  const records = kept.flatMap((one): ISoundTuningTab[] => {
    if (!isRecord(one) || !isRecord(one.pin)) {
      return [];
    }
    const { kind, name, id } = one.pin;
    if (typeof kind !== 'string' || typeof name !== 'string') {
      return [];
    }
    const pin = {
      kind,
      name,
      ...(typeof id === 'string' ? { id } : {}),
    } as ISoundPin;
    const key = soundChatKeyOf(soundRecordOfPin(pin));
    return key === SOUND_CHAT_KEY ? [] : [{ key, pin }];
  });
  return [GENERAL_TAB, ...records.slice(0, SOUND_TABS_MOST)];
};

let state: ISoundChatState = {
  open: false,
  hearing: 'draft',
  pins: [],
  front: SOUND_CHAT_KEY,
  tabs: storedTabs(),
  output: { waiting: [] },
};
const listeners = new Set<() => void>();

const set = (patch: Partial<ISoundChatState>) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};

const bridge = () => window.electron?.ipcRenderer;

export const readSoundChat = (): ISoundChatState => state;

/** The preset the chat's draft is a changed version of, while it has one. */
export const soundDraftOrigin = (): string | undefined =>
  state.kept?.kind === 'draft' ? state.kept.profile.tunedFrom : undefined;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSoundChat = (): ISoundChatState =>
  useSyncExternalStore(subscribe, readSoundChat, readSoundChat);

/** The DSP page's key: the chat's pane out beside the page. */
export const openSoundChat = () => set({ open: true });

export const closeSoundChat = () => set({ open: false });

/** What the chat keeps as playing, read once as the window starts. */
export const loadSoundKept = async (): Promise<TSoundKept | undefined> => {
  const kept = (await bridge()?.soundChatKept?.()) ?? undefined;
  set({
    ...(kept ? { kept } : {}),
    hearing: kept?.kind === 'before' ? 'before' : 'draft',
  });
  return kept;
};

/** A draft put on, or the sound from before brought back: kept, and told. */
export const keepSoundPlaying = (
  kept: TSoundKept | undefined,
  tellMain = true,
) => {
  const {
    kept: _was,
    savedAs: _saved,
    savedFor: _for,
    savedPartOff: _off,
    keepFor,
    ...rest
  } = state;
  state = {
    ...rest,
    ...(kept ? { kept } : {}),
    // The draft's record goes with the draft, and with it when it goes.
    ...(kept && keepFor ? { keepFor } : {}),
    hearing: kept?.kind === 'before' ? 'before' : 'draft',
  };
  listeners.forEach((listener) => listener());
  if (tellMain) {
    bridge()
      ?.soundChatPlaying?.(kept)
      .catch(() => undefined);
  }
};

/** The draft was saved as a preset: said until another draft is put on. */
export const noteSoundSaved = (
  savedAs: string,
  savedFor?: TSoundKeepFor,
  savedPartOff?: 'songs' | 'albums',
) => {
  const { savedFor: _was, savedPartOff: _off, ...rest } = state;
  state = {
    ...rest,
    savedAs,
    ...(savedFor ? { savedFor } : {}),
    ...(savedPartOff ? { savedPartOff } : {}),
  };
  listeners.forEach((listener) => listener());
};

/**
 * What was kept has been said, and the work is on something else now: the
 * member's next message, another conversation, another Smart EQ run. It was
 * said until the next draft was put on, so a new album's tuning went on for
 * minutes under "now plays with this album" and the album before's Play
 * (Ivan, 2026-12-11: "still on top referencing prev tune").
 */
export const forgetSoundSaved = () => {
  if (state.savedAs === undefined) {
    return;
  }
  const {
    savedAs: _saved,
    savedFor: _for,
    savedPartOff: _off,
    ...rest
  } = state;
  state = rest;
  listeners.forEach((listener) => listener());
};

/** The part was switched on, or the offer waved away. */
export const dismissSoundPartOff = () => {
  const { savedPartOff: _off, ...rest } = state;
  state = rest;
  listeners.forEach((listener) => listener());
};

/** The record the draft playing is for, said by what made it. */
export const setSoundKeepFor = (keepFor: TSoundKeepFor | undefined) => {
  const { keepFor: _was, ...rest } = state;
  state = keepFor ? { ...rest, keepFor } : rest;
  listeners.forEach((listener) => listener());
};

export const setSoundHearing = (hearing: TSoundHearing) => set({ hearing });

/** One more reference on the message being written. */
export const pinSoundReference = (pin: ISoundPin) =>
  set({ pins: withPin(state.pins, pin) });

export const unpinSoundReference = (pin: ISoundPin) =>
  set({ pins: state.pins.filter((one) => !samePin(one, pin)) });

/** The record the pane was asked for, until the pane has acted on it. */
export const askSoundChatFor = (asked: ISoundAsked | undefined) => {
  const { asked: _was, ...rest } = state;
  state = asked ? { ...rest, asked } : rest;
  listeners.forEach((listener) => listener());
};

/** The pins of the conversation come back to, in place of what stood. */
export const setSoundPins = (pins: readonly ISoundPin[]) => set({ pins });

/** A new conversation starts with nothing pinned. */
export const clearSoundPins = () => set({ pins: [] });

/** The front tuning's measurement, or its wait for the output, cancelled. */
export const cancelSoundMeasure = (key: string = state.front) =>
  bridge()?.soundChatCancel?.(key) ?? Promise.resolve();

/** Main's chat is the tuning `key` while the pane is up; none as it goes. */
export const tellSoundChatFront = (key: string | false) =>
  bridge()?.soundChatFront?.(key) ?? Promise.resolve();

const keepTabs = (tabs: readonly ISoundTuningTab[]) => {
  writeStored(
    TABS_KEY,
    JSON.stringify(tabs.filter(({ pin }) => pin).map(({ pin }) => ({ pin }))),
  );
};

/** The tab of a chat key, where the pane has one. */
export const soundTabOf = (key: string): ISoundTuningTab | undefined =>
  state.tabs.find((tab) => tab.key === key);

/**
 * The tuning of the record `pin` names, with a tab for it, or the general
 * one for a pin that names no record. Past the most tabs, the oldest one
 * that is neither shown nor busy goes; `busy` says which are.
 */
export const soundTuningFor = (
  pin: ISoundPin,
  busy: (key: string) => boolean = () => false,
): string => {
  const key = soundChatKeyOf(soundRecordOfPin(pin));
  if (key === SOUND_CHAT_KEY || soundTabOf(key)) {
    return key;
  }
  const { front } = state;
  let records = [...state.tabs.filter((tab) => tab.pin), { key, pin }];
  while (records.length > SOUND_TABS_MOST) {
    const gone = records.find(
      (tab) => tab.key !== front && tab.key !== key && !busy(tab.key),
    );
    if (!gone) {
      break;
    }
    records = records.filter((tab) => tab !== gone);
  }
  const tabs = [GENERAL_TAB, ...records];
  keepTabs(tabs);
  set({ tabs });
  return key;
};

/**
 * The pane shows the tuning `key`. Main is told by the pane, which is up
 * (`SoundChat.tsx`); the box takes the pins of the conversation found
 * there, or the record's own.
 */
export const showSoundTuning = (key: string) => {
  if (!isSoundChatKey(key) || key === state.front) {
    return;
  }
  const pin = soundTabOf(key)?.pin;
  set({ front: key, pins: pin ? [pin] : [] });
};

/** A record's tab closed: its conversation stays in its Past chats. */
export const closeSoundTuning = (key: string) => {
  if (key === SOUND_CHAT_KEY || !soundTabOf(key)) {
    return;
  }
  const tabs = state.tabs.filter((tab) => tab.key !== key);
  keepTabs(tabs);
  set({
    tabs,
    ...(state.front === key ? { front: SOUND_CHAT_KEY, pins: [] } : {}),
  });
};

/** Who has the output now, as main told it. */
export const setSoundOutputTurn = (output: ISoundOutputTurn) => set({ output });

export const readSoundOutputTurn = async () => {
  const turn = await bridge()?.soundOutputTurn?.();
  if (turn) {
    set({ output: turn });
  }
};

export const onSoundOutputTurn = (listener: (turn: ISoundOutputTurn) => void) =>
  bridge()?.onSoundOutputTurn?.(listener) ?? (() => undefined);

export const answerSoundAsk = (id: number, answer: TSoundAnswer) =>
  bridge()?.soundChatAnswer?.(id, answer) ?? Promise.resolve();

export const onSoundAsk = (listener: (ask: TSoundAsk) => void) =>
  bridge()?.onSoundChatAsk?.(listener) ?? (() => undefined);

export const onSoundProgress = (listener: (progress: ISoundProgress) => void) =>
  bridge()?.onSoundChatProgress?.(listener) ?? (() => undefined);
