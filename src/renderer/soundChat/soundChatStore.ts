/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { TSoundKeepFor } from './soundKeepFor';
import type { TSoundWaiting } from './soundLive';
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

/**
 * What the window knows of the sound chat besides its conversation, which
 * is the Studio chat's store: whether its pane is in the sound panel, the
 * draft playing, which side of Before / Draft is being heard, and how far a
 * measurement has got.
 */

/** A record the pane was asked for, and whether its chat is to work again. */
export interface ISoundAsked {
  pin: ISoundPin;
  /** A conversation the record already had is set to work again too. */
  again: boolean;
}

interface ISoundChatState {
  /** The chat's pane is out: beside the DSP page, and beside the Library
   * (`SoundChatColumn.tsx`). */
  open: boolean;
  /** What a draft or a Bring back left playing; none before the first draft. */
  kept?: TSoundKept;
  /** Which of the two the member is hearing, while a draft is kept. */
  hearing: 'draft' | 'before';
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
  /** A song being measured, or the output being listened to. */
  progress?: ISoundProgress & { live?: boolean; waiting?: TSoundWaiting };
}

let state: ISoundChatState = {
  open: false,
  hearing: 'draft',
  pins: [],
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

export const setSoundHearing = (hearing: 'draft' | 'before') =>
  set({ hearing });

export const setSoundProgress = (
  progress:
    (ISoundProgress & { live?: boolean; waiting?: TSoundWaiting }) | undefined,
) => {
  const { progress: _was, ...rest } = state;
  state = progress && progress.total > 0 ? { ...rest, progress } : { ...rest };
  listeners.forEach((listener) => listener());
};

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

export const cancelSoundMeasure = () =>
  bridge()?.soundChatCancel?.() ?? Promise.resolve();

export const tellSoundChatFront = (on: boolean) =>
  bridge()?.soundChatFront?.(on) ?? Promise.resolve();

export const answerSoundAsk = (id: number, answer: TSoundAnswer) =>
  bridge()?.soundChatAnswer?.(id, answer) ?? Promise.resolve();

export const onSoundAsk = (listener: (ask: TSoundAsk) => void) =>
  bridge()?.onSoundChatAsk?.(listener) ?? (() => undefined);

export const onSoundProgress = (listener: (progress: ISoundProgress) => void) =>
  bridge()?.onSoundChatProgress?.(listener) ?? (() => undefined);
