/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  encodeRoomRecording,
  roomRecordingKey,
  type TRoomSpeaker,
} from '../../../common/dsp/roomRecording';
import { readRoomLayout, type IRoomFile } from '../../../main/rooms/roomLayout';
import { readWavChannels } from '../../../main/rooms/wavChannels';

const RATE = 48000;

/** Each ear's level says who it is: speaker number, and louder on its side. */
const LEVEL: Record<TRoomSpeaker, readonly [number, number]> = {
  FL: [0.9, 0.3],
  FR: [0.31, 0.91],
  C: [0.6, 0.6],
  SL: [0.8, 0.1],
  SR: [0.11, 0.81],
  RL: [0.7, 0.2],
  RR: [0.21, 0.71],
};

const ear = (level: number, taps = 64): Float32Array => {
  const out = new Float32Array(taps);
  out[3] = level;
  return out;
};

const file = (
  name: string,
  levels: number[],
  sampleRate = RATE,
): IRoomFile => ({
  name,
  wav: { sampleRate, channels: levels.map((level) => ear(level)) },
});

const read = (files: IRoomFile[]) => {
  const layout = readRoomLayout(files);
  if (typeof layout === 'string') {
    throw new Error(layout);
  }
  return layout;
};

const heard = (files: IRoomFile[]) =>
  Object.fromEntries(
    [...read(files).speakers].map(([speaker, [left, right]]) => [
      speaker,
      [Number(left[3].toFixed(2)), Number(right[3].toFixed(2))],
    ]),
  );

const pathsOf = (...speakers: TRoomSpeaker[]): number[] =>
  speakers.flatMap((speaker) => [...LEVEL[speaker]]);

describe('a room somebody brings', () => {
  it('reads two stereo files by their angle, whichever sign means left', () => {
    const expected = { FL: LEVEL.FL, FR: LEVEL.FR };
    // ASH: minus is left. The BBC: plus is left.
    expect(
      heard([
        file('BRIR_R02_P1_E0_A-30.wav', pathsOf('FL')),
        file('BRIR_R02_P1_E0_A30.wav', pathsOf('FR')),
      ]),
    ).toEqual(expected);
    expect(
      heard([
        file('BBCRD_LR_M+030.wav', pathsOf('FL')),
        file('BBCRD_LR_M-030.wav', pathsOf('FR')),
      ]),
    ).toEqual(expected);
  });

  it('reads a folder of seven speakers', () => {
    expect(
      heard([
        file('BBCRD_LR_M+000.wav', pathsOf('C')),
        file('BBCRD_LR_M+030.wav', pathsOf('FL')),
        file('BBCRD_LR_M-030.wav', pathsOf('FR')),
        file('BBCRD_LR_M+090.wav', pathsOf('SL')),
        file('BBCRD_LR_M-090.wav', pathsOf('SR')),
        file('BBCRD_LR_M+135.wav', pathsOf('RL')),
        file('BBCRD_LR_M-135.wav', pathsOf('RR')),
      ]),
    ).toEqual(LEVEL);
  });

  it('takes the pair nearest thirty degrees out of several fronts', () => {
    const layout = read([
      file('R_A-60.wav', [0.5, 0.1]),
      file('R_A60.wav', [0.1, 0.5]),
      file('R_A-30.wav', pathsOf('FL')),
      file('R_A30.wav', pathsOf('FR')),
    ]);
    expect(layout.sources.get('FL')).toBe('R_A-30.wav');
    expect(layout.sources.get('FR')).toBe('R_A30.wav');
  });

  it('takes the rears made for films out of a folder of every angle', () => {
    const angles = [25, 30, 60, 90, 110, 120, 135, 150];
    const layout = read(
      angles.flatMap((angle) => [
        file(`R_A-${angle}.wav`, [0.9, 0.2]),
        file(`R_A${angle}.wav`, [0.2, 0.9]),
      ]),
    );
    expect(Object.fromEntries(layout.sources)).toEqual({
      FL: 'R_A-30.wav',
      FR: 'R_A30.wav',
      SL: 'R_A-90.wav',
      SR: 'R_A90.wav',
      RL: 'R_A-135.wav',
      RR: 'R_A135.wav',
    });
  });

  it('tells HeSuVi\u2019s fourteen channels from Impulcifer\u2019s by the ears', () => {
    const { FL, FR, C, SL, SR, RL, RR } = LEVEL;
    const hesuvi = [
      FL[0],
      FL[1],
      SL[0],
      SL[1],
      RL[0],
      RL[1],
      C[0],
      FR[1],
      FR[0],
      SR[1],
      SR[0],
      RR[1],
      RR[0],
      C[1],
    ];
    expect(heard([file('anything.wav', hesuvi)])).toEqual(LEVEL);
    expect(
      heard([
        file('anything.wav', pathsOf('FL', 'FR', 'C', 'RL', 'RR', 'SL', 'SR')),
      ]),
    ).toEqual(LEVEL);
  });

  it('reads a true-stereo file', () => {
    expect(heard([file('room.wav', pathsOf('FL', 'FR'))])).toEqual({
      FL: LEVEL.FL,
      FR: LEVEL.FR,
    });
  });

  it('mirrors a speaker that has no opposite, and says so', () => {
    const layout = read([file('left speaker.wav', pathsOf('FL'))]);
    expect([...layout.speakers.keys()]).toEqual(['FL', 'FR']);
    expect(layout.mirrored).toEqual(['FR']);
    expect(layout.speakers.get('FR')?.[1][3]).toBeCloseTo(0.9);
  });

  it('says why it refuses the rest', () => {
    expect(readRoomLayout([file('church.wav', [1])])).toBe('one-ear');
    expect(readRoomLayout([file('odd.wav', [1, 1, 1])])).toBe('one-ear');
    expect(readRoomLayout([file('six.wav', [1, 1, 1, 1, 1, 1])])).toBe(
      'unknown-channels',
    );
    expect(
      readRoomLayout([
        file('A-30.wav', [1, 0.2]),
        file('A30.wav', [0.2, 1], 44100),
      ]),
    ).toBe('mixed-files');
    expect(readRoomLayout([file('A90.wav', [1, 0.2])])).toBe('no-front-pair');
  });
});

/** A WAV of `channels` 24-bit channels, as most rooms are published. */
const wavOf = (channels: number, frames: number, rate = RATE): Buffer => {
  const data = Buffer.alloc(channels * frames * 3);
  for (let at = 0; at < channels * frames; at += 1) {
    data.writeIntLE(
      ((at % channels) + 1) * 100000 * (at % 2 ? -1 : 1),
      at * 3,
      3,
    );
  }
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(channels, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * channels * 3, 28);
  head.writeUInt16LE(channels * 3, 32);
  head.writeUInt16LE(24, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
};

describe('a WAV somebody downloaded', () => {
  it('gives every channel its own samples', () => {
    const { channels, sampleRate } = readWavChannels(wavOf(14, 32));
    expect(sampleRate).toBe(RATE);
    expect(channels).toHaveLength(14);
    expect(channels[4][0]).toBeCloseTo(500000 / 0x800000, 6);
    expect(channels[5][0]).toBeCloseTo(-600000 / 0x800000, 6);
  });

  it.each([
    ['cut short', wavOf(4, 64).subarray(0, 400)],
    ['of many channels', wavOf(17, 8)],
    ['longer than any room', wavOf(1, 8000 * 7, 8000)],
    ['with no samples', wavOf(2, 0)],
    ['at an impossible rate', wavOf(2, 8, 100)],
    [
      'that is not one',
      Buffer.from('not a wave file at all, only some words here'),
    ],
  ])('refuses one %s', (_, bytes) => {
    expect(() => readWavChannels(bytes)).toThrow();
  });
});

describe('the room as the engine reads it', () => {
  it('is byte for byte what the engine\u2019s own test reads', () => {
    const of = (...taps: number[]) => Float32Array.from(taps);
    const near = of(0, 0.75, 0.5, 0.25, 0.125, 0);
    const far = of(0, 0, 0.25, 0.125, 0.0625, 0);
    const middle = of(0, 0.5, 0.25, 0, 0, 0);
    const bytes = encodeRoomRecording({
      sampleRate: RATE,
      speakers: new Map([
        ['FL', [near, far]],
        ['FR', [far, near]],
        ['C', [middle, middle]],
      ]),
    });
    // `room_recording_file_test.cpp` holds these same bytes.
    expect(Buffer.from(bytes).toString('hex')).toBe(
      [
        '464551524f4f4d31de74fe0380bb00000600000007000000000000000000403f0000003f',
        '0000803e0000003e0000000000000000000000000000803e0000003e0000803d00000000',
        '00000000000000000000803e0000003e0000803d00000000000000000000403f0000003f',
        '0000803e0000003e00000000000000000000003f0000803e000000000000000000000000',
        '000000000000003f0000803e000000000000000000000000',
      ].join(''),
    );
    expect(roomRecordingKey(bytes)).toBe(67007710);
    expect(roomRecordingKey(bytes.subarray(0, 24))).toBeUndefined();
    expect(roomRecordingKey(Buffer.from('# a head, not a room, at all'))).toBe(
      undefined,
    );
  });

  it('is never written without its front pair', () => {
    expect(() =>
      encodeRoomRecording({
        sampleRate: RATE,
        speakers: new Map([['FL', [ear(1), ear(1)]]]),
      }),
    ).toThrow();
  });
});
