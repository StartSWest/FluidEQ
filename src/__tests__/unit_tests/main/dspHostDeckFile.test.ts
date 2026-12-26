/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DspHostSupervisor } from '../../../main/dspHost/supervisor';
import {
  HOST_COMMANDS,
  HOST_STATUS,
  encodeDeckFilePayload,
} from '../../../main/dspHost/wire';

/** The host's own reading of it (`take_fold_trim`), for the test to compare. */
const readAsHost = (payload: Buffer) => {
  const end = payload.indexOf(0);
  return end < 0
    ? { path: payload.toString('utf8'), trimDb: 0 }
    : {
        path: payload.subarray(0, end).toString('utf8'),
        trimDb: payload.readDoubleLE(end + 1),
      };
};

describe('a file put on a deck', () => {
  it('is its path and nothing else where there is nothing to say of it', () => {
    const plain = Buffer.from('D:\\Björk.flac', 'utf8');
    expect(encodeDeckFilePayload('D:\\Björk.flac')).toEqual(plain);
    expect(encodeDeckFilePayload('D:\\Björk.flac', 0)).toEqual(plain);
    expect(encodeDeckFilePayload('D:\\Björk.flac', Number.NaN)).toEqual(plain);
  });

  it('is told how far under its level it plays, after its path', () => {
    const payload = encodeDeckFilePayload('D:\\Björk.flac', -3.25);
    expect(readAsHost(payload)).toEqual({
      path: 'D:\\Björk.flac',
      trimDb: -3.25,
    });
    expect(payload).toHaveLength(Buffer.byteLength('D:\\Björk.flac') + 1 + 8);
  });

  it('is asked about each time, for the song and for the next one', async () => {
    const host = new DspHostSupervisor({
      executablePath: 'host',
      expectedParameterCount: 1,
      foldTrimDb: (path) => (path === 'wide.wav' ? -1.5 : undefined),
    });
    const sent = jest
      .spyOn(host as unknown as { send: jest.Mock }, 'send')
      .mockResolvedValue({ status: HOST_STATUS.applied, sanitizedValue: 1 });
    await host.loadDeck(0, 'wide.wav');
    await host.loadDeckFor('spare', 'wide.wav', 2);
    await host.loadDeck(1, 'stereo.wav');
    const loads = sent.mock.calls.map(([command, fields]) => {
      expect(command).toBe(HOST_COMMANDS.loadDeck);
      expect(fields.parameterId).toBe(fields.payload.byteLength);
      return readAsHost(fields.payload);
    });
    expect(loads).toEqual([
      { path: 'wide.wav', trimDb: -1.5 },
      { path: 'wide.wav', trimDb: -1.5 },
      { path: 'stereo.wav', trimDb: 0 },
    ]);
  });
});
