/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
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

export type TSoundStart = 'new' | 'tune';

interface ISoundChatState {
  /** The chat is in the sound panel, in place of the output's cards. */
  open: boolean;
  /** Counts each press of the DSP page's key, so the panel can come out. */
  asked: number;
  /** What a draft or a Bring back left playing; none before the first draft. */
  kept?: TSoundKept;
  /** Which of the two the member is hearing, while a draft is kept. */
  hearing: 'draft' | 'before';
  /** The name the last draft was saved under, until the next draft. */
  savedAs?: string;
  /** The references pinned to the message being written. */
  pins: readonly ISoundPin[];
  /**
   * What the next draft starts from, once the member has said: a new preset
   * made from nothing, or the sound that is playing. Unsaid, it follows what
   * plays (`SoundStartPick.tsx`).
   */
  start?: TSoundStart;
  /** A song being measured, or the output being listened to. */
  progress?: ISoundProgress & { live?: boolean };
}

let state: ISoundChatState = {
  open: false,
  asked: 0,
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

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSoundChat = (): ISoundChatState =>
  useSyncExternalStore(subscribe, readSoundChat, readSoundChat);

/** The DSP page's key: the chat into the sound panel, and the panel out. */
export const openSoundChat = () => set({ open: true, asked: state.asked + 1 });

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
  const { kept: _was, savedAs: _saved, ...rest } = state;
  state = {
    ...rest,
    ...(kept ? { kept } : {}),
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
export const noteSoundSaved = (savedAs: string) => set({ savedAs });

export const setSoundHearing = (hearing: 'draft' | 'before') =>
  set({ hearing });

export const setSoundProgress = (
  progress: (ISoundProgress & { live?: boolean }) | undefined,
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

export const setSoundStart = (start: TSoundStart) => set({ start });

/** The message went: its pins went with it. */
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
