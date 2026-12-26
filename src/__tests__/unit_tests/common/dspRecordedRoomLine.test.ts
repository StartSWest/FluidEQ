/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readFileSync } from 'fs';
import { join } from 'path';
import {
  CHAIN_PARAM_LEAD,
  CHAIN_ROOM_TAG,
  chainWireLength,
  encodeChainSettings,
  isChainWirePayload,
  roomRecordingOnWire,
} from '../../../common/dsp/chainWire';
import { DSP_DEFAULTS } from '../../../common/dsp/chainDefaults';
import { recordedRoomSettings } from '../../../renderer/dsp/rooms/recordedRoom';
import { CHAIN_DIALOGUE_TAG } from '../../../common/dsp/dialogueWire';
import {
  ENGINE_RECORDED_ROOMS_SINCE,
  engineReadsOf,
  lineForEngine,
} from '../../../common/dsp/engineLine';

/**
 * A rack with a recorded room, all the way to an engine that plays one and to
 * one that does not. Choosing one cost an output its whole rack: the app
 * refused to send it, the engine to read it, and an older engine was handed
 * the third renderer with the Room off (2026-12-24).
 */

const KEY = 361_899_759;

const rackWith = (recording: number) =>
  encodeChainSettings({
    ...DSP_DEFAULTS,
    enabled: true,
    room: {
      ...DSP_DEFAULTS.room,
      enabled: true,
      rendererVersion: 2,
      recording,
    },
    dialogue: { ...DSP_DEFAULTS.dialogue, enabled: true },
  });

/** The Room's trailer: tag, schema, count, and then its renderer. */
const roomTrailerAt = (line: readonly number[]) =>
  chainWireLength(line[CHAIN_PARAM_LEAD - 1]) + 1;
const rendererOf = (line: readonly number[]) => line[roomTrailerAt(line) + 3];

const engine = (minorsBack: number) => {
  const [major, minor] = ENGINE_RECORDED_ROOMS_SINCE;
  return engineReadsOf(`${major}.${minor - minorsBack}.0.0`);
};

describe('a recorded room on the rack\u2019s line', () => {
  it('is named by its key and by the renderer the engine\u2019s header gives it', () => {
    const header = readFileSync(
      join(
        __dirname,
        '../../../../native/dsp-core/include/fluideq/room_recording.h',
      ),
      'utf8',
    );
    const line = rackWith(KEY);
    expect(line[roomTrailerAt(line)]).toBe(CHAIN_ROOM_TAG);
    expect(roomRecordingOnWire(line)).toBe(KEY);
    expect(rendererOf(line)).toBe(
      Number(/#define FEQ_ROOM_RECORDED (\d+)/.exec(header)?.[1]),
    );
  });

  it('is the line the engine\u2019s own test plays a room from', () => {
    const header = readFileSync(
      join(
        __dirname,
        '../../../../native/system-apo/tests/recorded_room_line_fixture.h',
      ),
      'utf8',
    );
    const frozen = [...header.matchAll(/^ {4}"([^"]*)"/gm)]
      .map((match) => match[1])
      .join('');
    expect(
      encodeChainSettings({
        ...DSP_DEFAULTS,
        enabled: true,
        room: recordedRoomSettings(DSP_DEFAULTS.room, KEY),
      }),
    ).toEqual(frozen.trim().split(/\s+/).map(Number));
  });

  it('is a line main takes, where a renderer nobody has is not', () => {
    const line = rackWith(KEY);
    expect(isChainWirePayload(line)).toBe(true);
    const unknown = [...line];
    unknown[roomTrailerAt(line) + 3] = 4;
    expect(isChainWirePayload(unknown)).toBe(false);
  });

  it('goes whole to an engine that plays it', () => {
    const line = rackWith(KEY);
    expect(lineForEngine(line, engine(0))).toEqual(line);
  });

  it('goes to an older one with the Room off and nothing it cannot read', () => {
    const line = rackWith(KEY);
    const older = lineForEngine(line, engine(1));
    expect(roomRecordingOnWire(older)).toBe(0);
    expect(rendererOf(older)).toBe(2);
    expect(isChainWirePayload(older)).toBe(true);
    // Three words changed: the switch, the room's number and its renderer.
    expect(older).toHaveLength(line.length);
    expect(older.filter((value, at) => value !== line[at])).toHaveLength(3);
    // The rest of the rack is still behind it.
    expect(older).toContain(CHAIN_DIALOGUE_TAG);
  });

  it('leaves the stages after it to be found and taken off', () => {
    const reads = { ...engine(0), dialogue: false };
    expect(lineForEngine(rackWith(KEY), reads)).not.toContain(
      CHAIN_DIALOGUE_TAG,
    );
  });

  it('changes nothing for a room of the app\u2019s own', () => {
    const line = rackWith(0);
    expect(lineForEngine(line, engine(1))).toEqual(line);
  });
});
