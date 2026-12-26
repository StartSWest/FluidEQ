/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  layoutOfRecipe,
  readApoRoomRecipe,
  recipeFiles,
  type IRoomRecipe,
} from '../../../main/rooms/apoRoomRecipe';
import type { IWavChannels } from '../../../main/rooms/wavChannels';

const RECIPE = 'C:\\rooms\\configs\\stereo\\room.txt';

const STEREO = `Room: Studio B
Speaker setup: 2.0 Stereo

Copy: LL=L LR=L RL2=R RR2=R
Channel: LL LR
Convolution: ..\\..\\irs\\left.wav
Channel: RL2 RR2
Convolution: ..\\..\\irs\\right.wav
Copy: L=LL+RL2 R=LR+RR2`;

const recipeOf = (texts: Record<string, string>): IRoomRecipe => {
  const recipe = readApoRoomRecipe(RECIPE, (file) => texts[file]);
  if (typeof recipe === 'string') {
    throw new Error(recipe);
  }
  return recipe;
};

const wav = (levels: number[], sampleRate = 44100): IWavChannels => ({
  sampleRate,
  channels: levels.map((level) => Float32Array.of(0, level)),
});

const LEFT = 'C:\\rooms\\irs\\left.wav';
const RIGHT = 'C:\\rooms\\irs\\right.wav';

const heard = (recipe: IRoomRecipe, files: Record<string, IWavChannels>) => {
  const layout = layoutOfRecipe(recipe, new Map(Object.entries(files)));
  if (typeof layout === 'string') {
    throw new Error(layout);
  }
  return Object.fromEntries(
    [...layout.speakers].map(([speaker, ears]) => [
      speaker,
      ears.map((ear) => Number(ear[1].toFixed(3))),
    ]),
  );
};

describe('a room written as an Equalizer APO config', () => {
  it('finds each speaker and ear, and the name', () => {
    const recipe = recipeOf({ [RECIPE]: STEREO });
    expect(recipe.name).toBe('Studio B');
    expect(recipe.leftOut).toBe(false);
    expect(recipeFiles(recipe)).toEqual([LEFT, RIGHT]);
    expect(
      heard(recipe, { [LEFT]: wav([0.9, 0.3]), [RIGHT]: wav([0.2, 0.8]) }),
    ).toEqual({ FL: [0.9, 0.3], FR: [0.2, 0.8] });
  });

  it('follows the config that includes it, and leaves its EQ out', () => {
    const main = `Preamp: -6 dB
Include: ..\\other\\brir.txt
Filter 1: ON PK Fc 1000 Hz Gain -3 dB Q 1.4`;
    const recipe = recipeOf({
      [RECIPE]: main,
      'C:\\rooms\\configs\\other\\brir.txt': STEREO,
    });
    expect(recipe.leftOut).toBe(true);
    expect(
      heard(recipe, { [LEFT]: wav([1, 0.5]), [RIGHT]: wav([0.5, 1]) }),
    ).toEqual({ FL: [0.501, 0.251], FR: [0.251, 0.501] });
  });

  it('reads seven speakers, and one file of four channels in the round', () => {
    const recipe = recipeOf({
      [RECIPE]: `Copy: A=L B=L D=R E=R F=C+SUB G=C+SUB
Channel: A B D E
Convolution: "four.wav"
Channel: F G
Convolution: centre.wav
Copy: L=A+D+0.5*F R = B + E + -6dB*G C=0*C`,
    });
    const four = 'C:\\rooms\\configs\\stereo\\four.wav';
    const centre = 'C:\\rooms\\configs\\stereo\\centre.wav';
    expect(
      heard(recipe, {
        [four]: wav([0.9, 0.3, 0.2, 0.8]),
        [centre]: wav([0.6, 0.4]),
      }),
    ).toEqual({ FL: [0.9, 0.3], FR: [0.2, 0.8], C: [0.3, 0.2] });
  });

  it('is not fooled by a config that is no room', () => {
    const none = (text: string) =>
      readApoRoomRecipe(RECIPE, (file) => (file === RECIPE ? text : undefined));
    expect(none('Convolution: hall.wav')).toBe('no-room');
    expect(none('Preamp: -3 dB')).toBe('no-room');
    expect(none('')).toBe('no-room');
  });

  it('opens nothing on a network, and stops at a config that includes itself', () => {
    const opened: string[] = [];
    const read = (text: string) => (file: string) => {
      opened.push(file);
      return text;
    };
    expect(
      readApoRoomRecipe(RECIPE, read('Include: \\\\server\\share\\a.txt')),
    ).toBe('unsafe-path');
    expect(
      readApoRoomRecipe(RECIPE, read('Convolution: //server/share/a.wav')),
    ).toBe('unsafe-path');
    expect(opened).toEqual([RECIPE, RECIPE]);
    expect(readApoRoomRecipe(RECIPE, read('Include: room.txt'))).toBe(
      'too-deep',
    );
  });

  it('refuses files at two rates, or one that is missing', () => {
    const recipe = recipeOf({ [RECIPE]: STEREO });
    const left: [string, IWavChannels] = [LEFT, wav([1, 0.5])];
    expect(layoutOfRecipe(recipe, new Map([left]))).toBe('mixed-files');
    expect(
      layoutOfRecipe(recipe, new Map([left, [RIGHT, wav([0.5, 1], 48000)]])),
    ).toBe('mixed-files');
  });
});
