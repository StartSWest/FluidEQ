/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A recorded room written as an Equalizer APO config.
 *
 * Equalizer APO has no word for a room. A config makes one out of three: Copy
 * gives every speaker two channels of its own, Convolution runs a file over
 * them, and a last Copy sums them into the two ears. Followed line by line it
 * says exactly which channel of which file is which speaker in which ear, and
 * what it means does not depend on how the author named anything.
 */

import path from 'path';
import {
  ROOM_SPEAKER_NAMES,
  TEarPair,
  TRoomSpeaker,
} from '../../common/dsp/roomRecording';
import { evened, IRoomLayout, TRoomLayoutRefusal } from './roomLayout';
import type { IWavChannels } from './wavChannels';

/** One channel of one file, on its way to an ear. */
interface IRecipePath {
  file: string;
  channel: number;
  gain: number;
}

export interface IRoomRecipe {
  /** What the author called the room, where they did. */
  name: string | undefined;
  speakers: ReadonlyMap<TRoomSpeaker, readonly [IRecipePath[], IRecipePath[]]>;
  /** An equaliser or a delay stood in it too, and is not part of the room. */
  leftOut: boolean;
}

export type TRecipeRefusal = 'no-room' | 'unsafe-path' | 'too-deep';

/** What a channel carries: a speaker's sound, before or after a file. */
interface ITerm {
  speaker: string;
  gain: number;
  file?: string;
  channel?: number;
}

/** Equalizer APO's names, its numbers for them, and the Room's own. */
const INPUTS: readonly (readonly [string, string, string])[] = [
  ['L', '1', 'FL'],
  ['R', '2', 'FR'],
  ['C', '3', 'C'],
  ['SUB', '4', 'SUB'],
  ['RL', '5', 'RL'],
  ['RR', '6', 'RR'],
  ['SL', '7', 'SL'],
  ['SR', '8', 'SR'],
];

const nameOf = (written: string): string => {
  const upper = written.trim().toUpperCase();
  if (upper === 'LFE') {
    return 'SUB';
  }
  return INPUTS.find(([, number]) => number === upper)?.[0] ?? upper;
};

/** Includes inside includes: a config that includes itself has no end. */
const MAX_DEPTH = 4;

/**
 * A path a downloaded file names. A network one is refused rather than
 * opened: Windows would sign in to the server it points at.
 */
const besideRecipe = (from: string, named: string): string | undefined => {
  const file = path.win32.resolve(path.win32.dirname(from), named);
  return /^[a-z]:\\/i.test(file) ? file : undefined;
};

const parseSum = (
  written: string,
  channels: ReadonlyMap<string, readonly ITerm[]>,
): ITerm[] =>
  written.split('+').flatMap((part) => {
    const pieces = part.split('*').map((piece) => piece.trim());
    const factor = pieces.length > 1 ? pieces[0] : '1';
    const gain = /db$/i.test(factor)
      ? 10 ** (Number(factor.slice(0, -2)) / 20)
      : Number(factor);
    if (!Number.isFinite(gain) || gain === 0) {
      return [];
    }
    return (channels.get(nameOf(pieces[pieces.length - 1])) ?? []).map(
      (term) => ({ ...term, gain: term.gain * gain }),
    );
  });

export const readApoRoomRecipe = (
  file: string,
  /** The text of a config by its full path, or nothing when unreadable. */
  read: (file: string) => string | undefined,
): IRoomRecipe | TRecipeRefusal => {
  let channels = new Map<string, readonly ITerm[]>(
    INPUTS.map(([apo, , speaker]) => [apo, [{ speaker, gain: 1 }]]),
  );
  let selected: string[] | undefined;
  let name: string | undefined;
  let leftOut = false;
  let refusal: TRecipeRefusal | undefined;

  const follow = (at: string, depth: number): void => {
    if (depth > MAX_DEPTH) {
      refusal = 'too-deep';
      return;
    }
    (read(at) ?? '').split(/\r?\n/).forEach((line) => {
      const said =
        /^\s*(#?)\s*([A-Za-z][A-Za-z ]*?)\s*\d*\s*:\s*(.*?)\s*$/.exec(line);
      if (said === null || refusal !== undefined) {
        return;
      }
      const [, comment, word, value] = said;
      const command = word.toLowerCase();
      if (command === 'room') {
        name = name ?? value;
      }
      if (comment === '#') {
        return;
      }
      if (command === 'channel') {
        selected = /^all$/i.test(value)
          ? undefined
          : value.split(/\s+/).map(nameOf);
      } else if (command === 'copy') {
        // Every sum reads the channels as they were before the line.
        const before = channels;
        channels = new Map(before);
        value
          .replace(/\s*([=+*])\s*/g, '$1')
          .split(/\s+/)
          .forEach((assignment) => {
            const [target, sum] = assignment.split('=');
            if (sum !== undefined) {
              channels.set(nameOf(target), parseSum(sum, before));
            }
          });
      } else if (command === 'preamp') {
        const gain = 10 ** (Number.parseFloat(value) / 20);
        if (Number.isFinite(gain)) {
          (selected ?? [...channels.keys()]).forEach((channel) =>
            channels.set(
              channel,
              (channels.get(channel) ?? []).map((term) => ({
                ...term,
                gain: term.gain * gain,
              })),
            ),
          );
        }
      } else if (command === 'convolution' || command === 'include') {
        const target = besideRecipe(at, value.replace(/^"|"$/g, ''));
        if (target === undefined) {
          refusal = 'unsafe-path';
        } else if (command === 'include') {
          follow(target, depth + 1);
        } else {
          // The file's channels go round the selected ones in turn, which
          // needs its channel count: kept as the place in the round.
          (selected ?? INPUTS.map(([apo]) => apo)).forEach((channel, place) =>
            channels.set(
              channel,
              (channels.get(channel) ?? []).flatMap((term) =>
                // A second file over the first is a headphone's correction.
                term.file === undefined
                  ? [{ ...term, file: target, channel: place }]
                  : [term],
              ),
            ),
          );
        }
      } else if (['filter', 'graphiceq', 'delay'].includes(command)) {
        leftOut = true;
      }
    });
  };
  follow(file, 0);
  if (refusal !== undefined) {
    return refusal;
  }

  const toEar = (ear: 'L' | 'R', speaker: TRoomSpeaker): IRecipePath[] =>
    (channels.get(ear) ?? []).flatMap((term) =>
      term.speaker === speaker &&
      term.file !== undefined &&
      term.channel !== undefined
        ? [{ file: term.file, channel: term.channel, gain: term.gain }]
        : [],
    );
  const speakers = new Map(
    ROOM_SPEAKER_NAMES.flatMap((speaker) => {
      const ears = [toEar('L', speaker), toEar('R', speaker)] as const;
      return ears.every((ear) => ear.length > 0) ? [[speaker, ears]] : [];
    }) as [TRoomSpeaker, [IRecipePath[], IRecipePath[]]][],
  );
  return speakers.has('FL') && speakers.has('FR')
    ? { name, speakers, leftOut }
    : 'no-room';
};

/** The files a recipe plays, each once. */
export const recipeFiles = (recipe: IRoomRecipe): string[] => [
  ...new Set(
    [...recipe.speakers.values()].flatMap((ears) =>
      ears.flatMap((ear) => ear.map((one) => one.file)),
    ),
  ),
];

export const layoutOfRecipe = (
  recipe: IRoomRecipe,
  files: ReadonlyMap<string, IWavChannels>,
): IRoomLayout | TRoomLayoutRefusal => {
  const rates = new Set([...files.values()].map((wav) => wav.sampleRate));
  if (rates.size !== 1 || recipeFiles(recipe).some((one) => !files.has(one))) {
    return 'mixed-files';
  }
  const heard = (parts: readonly IRecipePath[]): Float32Array => {
    const tracks = parts.flatMap(({ file, channel, gain }) => {
      const recorded = files.get(file)?.channels;
      return recorded === undefined
        ? []
        : [{ gain, samples: recorded[channel % recorded.length] }];
    });
    const out = new Float32Array(
      Math.max(...tracks.map(({ samples }) => samples.length)),
    );
    tracks.forEach(({ gain, samples }) =>
      samples.forEach((sample, at) => {
        out[at] += gain * sample;
      }),
    );
    return out;
  };
  const speakers = new Map<TRoomSpeaker, TEarPair>();
  const sources = new Map<TRoomSpeaker, string>();
  recipe.speakers.forEach(([left, right], speaker) => {
    speakers.set(speaker, [heard(left), heard(right)]);
    sources.set(speaker, path.win32.basename(left[0].file));
  });
  return evened({
    sampleRate: [...rates][0],
    speakers,
    sources,
    mirrored: [],
  });
};
