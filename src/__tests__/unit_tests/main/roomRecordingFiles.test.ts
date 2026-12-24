/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import os from 'os';
import path from 'path';
import { DSP_DEFAULTS } from '../../../common/dsp/chain';
import {
  CHAIN_PARAM_LEAD,
  CHAIN_ROOM_TAG,
  encodeChainSettings,
  roomRecordingOnWire,
} from '../../../common/dsp/chainWire';
import {
  ENGINE_READS_ALL,
  ENGINE_RECORDED_ROOMS_SINCE,
  engineReadsOf,
  lineForEngine,
} from '../../../common/dsp/engineLine';
import { LIBRARY_ROOMS } from '../../../common/dsp/recordedRooms';
import { flushPendingWrites } from '../../../main/asyncWriter';
import { writeSystemDspChain } from '../../../main/systemDspChain';

const GUID = 'aaaaaaaa-1111-2222-3333-444455556666';
const [room, other] = LIBRARY_ROOMS;

/** The Room's switch, and after it the slot that says which room. */
const SWITCH = CHAIN_PARAM_LEAD - 45;
const WHICH = SWITCH + 1;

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
  });

let dir = '';
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-recording-'));
});
afterEach(async () => {
  await flushPendingWrites();
  fs.rmSync(dir, { recursive: true, force: true });
});

const written = () => path.join(dir, `fluideq-room-recording-${GUID}.txt`);
const rackText = () =>
  fs.readFileSync(path.join(dir, `fluideq-dsp-${GUID}.txt`), 'utf8');

const write = async (recording: number) => {
  await writeSystemDspChain(
    dir,
    rackWith(recording),
    `{${GUID}}`,
    undefined,
    () => Promise.resolve(ENGINE_READS_ALL),
  );
  await flushPendingWrites();
};

describe('a recorded room on the wire', () => {
  it('is named by its key, on a renderer of its own', () => {
    const values = rackWith(room.key);
    expect(roomRecordingOnWire(values)).toBe(room.key);
    expect(values[SWITCH]).toBe(1);
    expect(values[WHICH]).toBe(room.key);
    // The Room's trailer: its tag, schema and field count, then the renderer.
    const tag = values.indexOf(CHAIN_ROOM_TAG);
    expect(values[tag + 3]).toBe(3);
    expect(roomRecordingOnWire(rackWith(0))).toBe(0);
    expect(rackWith(0)[tag + 3]).toBe(2);
  });

  it('is the Room off for an engine that plays none', () => {
    const [major, minor] = ENGINE_RECORDED_ROOMS_SINCE;
    const reads = (at: number) => engineReadsOf(`${major}.${at}.0.0`);
    const values = rackWith(room.key);
    expect(lineForEngine(values, reads(minor))).toEqual(values);
    const older = lineForEngine(values, reads(minor - 1));
    expect(older[SWITCH]).toBe(0);
    expect(roomRecordingOnWire(older)).toBe(0);
    expect(older).toHaveLength(values.length);
    const builtIn = rackWith(0);
    expect(lineForEngine(builtIn, reads(minor - 1))).toEqual(builtIn);
  });
});

describe('the room beside the rack', () => {
  const shipped = (key: number) =>
    fs.readFileSync(
      path.join(__dirname, '../../../../assets/room/recorded', `${key}.fqroom`),
    );

  it('is the one the rack names, and is written once', async () => {
    await write(room.key);
    expect(fs.readFileSync(written()).equals(shipped(room.key))).toBe(true);
    expect(rackText()).toContain(String(room.key));
    const before = fs.statSync(written()).mtimeMs;
    await write(room.key);
    expect(fs.statSync(written()).mtimeMs).toBe(before);
    await write(other.key);
    expect(fs.readFileSync(written()).equals(shipped(other.key))).toBe(true);
  });

  it('is not written for a room of the app\u2019s own', async () => {
    await write(0);
    expect(fs.existsSync(written())).toBe(false);
  });

  it('leaves the rack playing, the Room off, when a room was thrown away', async () => {
    await write(123456789);
    expect(fs.existsSync(written())).toBe(false);
    expect(rackText().length).toBeGreaterThan(100);
    expect(rackText()).not.toContain('123456789');
  });
});
