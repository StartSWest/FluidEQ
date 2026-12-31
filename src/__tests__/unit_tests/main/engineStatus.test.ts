/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { EventEmitter } from 'events';
import path from 'path';

const isEqualizerAPOInstalledSpy = jest.fn().mockResolvedValue(false);
const noteFluidEngineRegisteredSpy = jest.fn();
const planEngineUpdateSpy = jest.fn();

/**
 * The comparison reads the real Program Files otherwise, which would make
 * this suite's answer depend on the machine it runs on. What it decides is
 * pinned in `engineUpdate.test.ts`; here it is only what the status carries.
 */
jest.mock('main/engineUpdate', () => ({
  planEngineUpdate: (...args: unknown[]) => planEngineUpdateSpy(...args),
}));

jest.mock('main/registry', () => ({
  isEqualizerAPOInstalled: (...args: unknown[]) =>
    isEqualizerAPOInstalledSpy(...args),
  noteFluidEngineRegistered: (...args: unknown[]) =>
    noteFluidEngineRegisteredSpy(...args),
}));

/**
 * `readFluidEngineStatus` shells out to the real setup helper by default,
 * which would make this suite depend on whether a native build happens to
 * exist on the machine it runs on. `child_process` is mocked so the probe
 * always resolves the same way here, regardless.
 */
class FakeChildProcess extends EventEmitter {
  stdout = new EventEmitter();

  stderr = new EventEmitter();
}

let fakeChild: FakeChildProcess;

jest.mock('child_process', () => ({
  execFile: jest.fn(() => fakeChild),
}));

// Imports come after jest.mock on purpose: the module under test reads the
// mocked dependency at import time, so hoisting the import above the mock
// would bind it to the real one and the test would exercise nothing.
// eslint-disable-next-line import/first
import {
  isFluidEngineSupported,
  parseFluidEngineStatus,
  readAudioEngineStatus,
} from 'main/engineStatus';

const ENGINE_DLL = 'FluidEQ-Engine.dll';

// Everything here is the Windows engine's: its setup helper and its Windows
// build check. Pinned, as `outputWatch.test.ts` does, so a run on Linux tests
// the same thing — Linux reads its own engine's files instead.
const platform = Object.getOwnPropertyDescriptor(process, 'platform');

beforeAll(() => {
  Object.defineProperty(process, 'platform', { value: 'win32' });
});

afterAll(() => {
  if (platform) {
    Object.defineProperty(process, 'platform', platform);
  }
});

beforeEach(() => {
  isEqualizerAPOInstalledSpy.mockClear();
  planEngineUpdateSpy.mockReset();
  planEngineUpdateSpy.mockResolvedValue({ kind: 'current' });
  fakeChild = new FakeChildProcess();
});

describe('deciding whether this Windows build can run the FluidEQ Engine', () => {
  it('accepts the exact 1803 build the APO plumbing shipped in', () => {
    expect(isFluidEngineSupported('10.0.17134')).toBe(true);
  });

  it('rejects a Windows 10 build older than 1803', () => {
    expect(isFluidEngineSupported('10.0.16299')).toBe(false);
  });

  it('rejects a pre-Windows-10 kernel version', () => {
    expect(isFluidEngineSupported('6.1.7601')).toBe(false);
  });

  it('accepts a current Windows 10/11 build', () => {
    expect(isFluidEngineSupported('10.0.26200')).toBe(true);
  });

  it('accepts any major version above 10', () => {
    expect(isFluidEngineSupported('11.0.0')).toBe(true);
  });
});

describe('parsing the status document', () => {
  it('reads the documented shape', () => {
    const status = parseFluidEngineStatus(
      JSON.stringify({
        installed: true,
        dllPath: 'C:\\dll',
        dllVersion: '1.0.0.0',
        configDir: 'C:\\config',
        endpoints: [
          {
            guid: '{A}',
            name: 'Speakers',
            attached: true,
            backupExists: false,
          },
        ],
      }),
    );
    expect(status).toEqual({
      installed: true,
      dllPath: 'C:\\dll',
      dllVersion: '1.0.0.0',
      configDir: 'C:\\config',
      endpoints: [{ guid: '{A}', attached: true, backupExists: false }],
    });
  });

  it('reads what stops Windows loading the engine, when the helper says', () => {
    const status = parseFluidEngineStatus(
      JSON.stringify({
        installed: true,
        endpoints: [],
        unsignedAllowed: false,
        runtimeBeside: true,
        everRan: false,
      }),
    );
    expect(status.unsignedAllowed).toBe(false);
    expect(status.runtimeBeside).toBe(true);
    expect(status.everRan).toBe(false);
  });

  it("reads who sits in an output's effect slots, and how many are free", () => {
    const status = parseFluidEngineStatus(
      JSON.stringify({
        installed: true,
        endpoints: [
          {
            guid: '{A}',
            attached: true,
            backupExists: true,
            effects: [
              { slot: 'sfx', from: 'list', clsid: '{THX}', name: 'THX' },
              {
                slot: 'efx',
                from: 'list',
                clsid: '{OURS}',
                name: 'FluidEQ Engine',
              },
              { slot: 'sfx', from: 'single', clsid: '{APO}', name: '' },
              // Not of the documented shape: dropped, the rest kept.
              { slot: 'zzz', from: 'list', clsid: '{X}', name: 'x' },
              'junk',
            ],
            emptySlots: 1,
          },
        ],
      }),
    );
    expect(status.endpoints[0].effects).toEqual([
      { slot: 'sfx', from: 'list', clsid: '{THX}', name: 'THX' },
      { slot: 'efx', from: 'list', clsid: '{OURS}', name: 'FluidEQ Engine' },
      { slot: 'sfx', from: 'single', clsid: '{APO}', name: '' },
    ]);
    expect(status.endpoints[0].emptySlots).toBe(1);
  });

  it('reads which slot the engine sits in on each output', () => {
    const status = parseFluidEngineStatus(
      JSON.stringify({
        installed: true,
        endpoints: [
          { guid: '{A}', attached: true, slot: 'mfx' },
          { guid: '{B}', attached: true, slot: 'lfx' },
          { guid: '{C}', attached: false, slot: null },
          // Not a slot this app knows: dropped, never passed through.
          { guid: '{D}', attached: true, slot: 'xfx' },
          { guid: '{E}', attached: true },
        ],
      }),
    );
    expect(status.endpoints.map((endpoint) => endpoint.slot)).toEqual([
      'mfx',
      'lfx',
      undefined,
      undefined,
      undefined,
    ]);
  });

  it('leaves them unknown for a helper too old to answer', () => {
    // Unknown must never read as "wrong": that would put a Windows
    // permission prompt in front of a machine where nothing is broken.
    const status = parseFluidEngineStatus(
      JSON.stringify({ installed: true, endpoints: [] }),
    );
    expect(status.unsignedAllowed).toBeUndefined();
    expect(status.runtimeBeside).toBeUndefined();
    expect(status.everRan).toBeUndefined();
  });

  it('reads an enumeration failure as not installed with no endpoints', () => {
    expect(parseFluidEngineStatus('{"error":"boom"}')).toEqual({
      installed: false,
      endpoints: [],
    });
  });

  it('reads non-JSON as not installed', () => {
    expect(parseFluidEngineStatus('not json')).toEqual({
      installed: false,
      endpoints: [],
    });
  });

  it('defaults endpoints to an empty list when the field is missing', () => {
    expect(parseFluidEngineStatus('{"installed":true}')).toEqual({
      installed: true,
      endpoints: [],
    });
  });

  /**
   * The Mic tab's own-effects card shows the helper's reading and nothing
   * guessed: what Windows runs on the mic (`effects_run`), whether the
   * switch took its own effects off, and what it took, each by its
   * registered name — in the shape `setup/main.cpp` writes them.
   */
  it("reads a microphone's own effects as the helper names them", () => {
    const status = parseFluidEngineStatus(
      JSON.stringify({
        installed: true,
        endpoints: [],
        microphones: [
          {
            guid: '{MIC}',
            name: 'Headset Microphone',
            attached: true,
            backupExists: true,
            runs: [{ clsid: '{OURS}', name: 'FluidEQ Engine' }],
            ownEffectsOff: true,
            ownEffectsTaken: [
              { clsid: '{RAZER}', name: 'Razer Voice' },
              // Everything a helper from 2026-11-25 reads of a class.
              {
                clsid: '{ELEVOC}',
                name: 'Elevoc Audio UAPO MFX',
                maker: 'Elevoc Technology Co.,Ltd',
                description: 'Elevoc Audio Effects Component',
                file: 'ElevocUAPO.dll',
                version: '1.0.1.984',
                windows: false,
                kind: 'mode',
              },
              // Blank text is absent; a kind it does not know is dropped.
              {
                clsid: '{PROXY}',
                name: 'Microsoft Audio Proxy Discover Effects APO',
                maker: 'Microsoft Corporation',
                description: '',
                file: 'MsApoFxProxy.dll',
                version: '  ',
                windows: true,
                kind: 'everywhere',
              },
              // A class that registered no name is still listed, unnamed.
              { clsid: '{BARE}' },
              // Not of the documented shape: dropped, the rest kept.
              { name: 'no clsid' },
              'junk',
            ],
          },
        ],
      }),
    );
    expect(status.microphones).toEqual([
      {
        guid: '{MIC}',
        name: 'Headset Microphone',
        attached: true,
        backupExists: true,
        runs: [{ clsid: '{OURS}', name: 'FluidEQ Engine' }],
        ownEffectsOff: true,
        ownEffectsTaken: [
          { clsid: '{RAZER}', name: 'Razer Voice' },
          {
            clsid: '{ELEVOC}',
            name: 'Elevoc Audio UAPO MFX',
            maker: 'Elevoc Technology Co.,Ltd',
            description: 'Elevoc Audio Effects Component',
            file: 'ElevocUAPO.dll',
            version: '1.0.1.984',
            kind: 'mode',
          },
          {
            clsid: '{PROXY}',
            name: 'Microsoft Audio Proxy Discover Effects APO',
            maker: 'Microsoft Corporation',
            file: 'MsApoFxProxy.dll',
            windows: true,
          },
          { clsid: '{BARE}', name: '' },
        ],
      },
    ]);
  });

  it('reads whether a device has an effects key, and why mics are missing', () => {
    const parse = (raw: Record<string, unknown>) =>
      parseFluidEngineStatus(JSON.stringify({ installed: true, ...raw }));
    const mic = { guid: '{MIC}', name: 'USB Mic', attached: false };
    const keyOf = (effectsKey?: unknown) =>
      parse({ microphones: [{ ...mic, effectsKey }] }).microphones?.[0]
        .effectsKey;
    expect(keyOf(false)).toBe(false);
    expect(keyOf(true)).toBe(true);
    // An older helper says nothing, and that is not "no".
    expect(keyOf()).toBeUndefined();
    expect(keyOf('false')).toBeUndefined();
    expect(
      parse({ microphones: [], microphonesError: 'Element not found.' })
        .microphonesError,
    ).toBe('Element not found.');
    expect(parse({ microphones: [] })).not.toHaveProperty('microphonesError');
  });

  it('says nothing of own effects the helper did not report', () => {
    const status = parseFluidEngineStatus(
      JSON.stringify({
        installed: true,
        endpoints: [],
        microphones: [
          // A helper before the switch: no runs, nothing taken.
          { guid: '{OLD}', name: 'Laptop Mic', attached: false },
          // Off said as anything but true is not off.
          {
            guid: '{ON}',
            name: 'USB Mic',
            attached: true,
            runs: [],
            ownEffectsOff: 'true',
            ownEffectsTaken: [],
          },
        ],
      }),
    );
    expect(status.microphones).toEqual([
      {
        guid: '{OLD}',
        name: 'Laptop Mic',
        attached: false,
        backupExists: false,
      },
      {
        guid: '{ON}',
        name: 'USB Mic',
        attached: true,
        backupExists: false,
        runs: [],
        ownEffectsTaken: [],
      },
    ]);
  });

  it('defaults an endpoint missing backupExists to false rather than dropping it', () => {
    const status = parseFluidEngineStatus(
      JSON.stringify({
        installed: true,
        endpoints: [{ guid: '{A}', attached: true }],
      }),
    );
    expect(status.endpoints).toEqual([
      { guid: '{A}', attached: true, backupExists: false },
    ]);
  });
});

describe('reading the combined audio engine status', () => {
  const resolveChild = () => {
    fakeChild.stdout.emit('data', '{"installed":false,"endpoints":[]}');
    fakeChild.emit('close', 0);
  };

  /**
   * The probe used to be skipped under `'fluid'`, which reported Equalizer
   * APO as absent on machines that have it — and the switch back to Equalizer
   * APO reads that field to decide whether to run APO's installer, so it ran
   * every time and asked for a reboot.
   */
  it('probes Equalizer APO even when the engine is fluid', async () => {
    isEqualizerAPOInstalledSpy.mockResolvedValueOnce(true);

    const promise = readAudioEngineStatus('C:\\userData', 'fluid');
    resolveChild();
    const status = await promise;

    expect(isEqualizerAPOInstalledSpy).toHaveBeenCalledTimes(1);
    expect(status.engine).toBe('fluid');
    expect(status.apo).toEqual({ installed: true });
  });

  // The flush gate remembers the helper's `installed` answer, so a status
  // the helper produced has to reach it — and one it did not (the helper
  // missing, or talking past the cap) must not, or "could not ask" becomes
  // "not installed" for every flush that follows.
  it('hands the helper’s own installed answer to the flush gate, and nothing else', async () => {
    noteFluidEngineRegisteredSpy.mockClear();

    let promise = readAudioEngineStatus('C:\\userData', 'fluid');
    fakeChild.stdout.emit('data', '{"installed":true,"endpoints":[]}');
    fakeChild.emit('close', 0);
    await promise;
    expect(noteFluidEngineRegisteredSpy).toHaveBeenCalledWith(true);

    fakeChild = new FakeChildProcess();
    promise = readAudioEngineStatus('C:\\userData', 'fluid');
    resolveChild();
    await promise;
    expect(noteFluidEngineRegisteredSpy).toHaveBeenLastCalledWith(false);

    noteFluidEngineRegisteredSpy.mockClear();
    fakeChild = new FakeChildProcess();
    promise = readAudioEngineStatus('C:\\userData', 'fluid');
    fakeChild.emit('error', new Error('helper missing'));
    await promise;
    expect(noteFluidEngineRegisteredSpy).not.toHaveBeenCalled();
  });

  // The helper's own "could not ask" document. It parses to "not installed"
  // for the dialog, and cached as that it refused every EQ change until the
  // app restarted — at login, before Windows Audio was up, on a machine
  // where the engine was installed and working.
  it('does not tell the flush gate "not installed" when the helper could not ask', async () => {
    noteFluidEngineRegisteredSpy.mockClear();

    let promise = readAudioEngineStatus('C:\\userData', 'fluid');
    fakeChild.stdout.emit('data', '{"error":"the audio stack is not up"}');
    fakeChild.emit('close', 3);
    const status = await promise;
    expect(status.fluid.installed).toBe(false);
    expect(noteFluidEngineRegisteredSpy).not.toHaveBeenCalled();

    // A document with an answer, but from a run that failed, is not an
    // answer either.
    fakeChild = new FakeChildProcess();
    promise = readAudioEngineStatus('C:\\userData', 'fluid');
    fakeChild.stdout.emit('data', '{"installed":false,"endpoints":[]}');
    fakeChild.emit('close', 3);
    await promise;
    expect(noteFluidEngineRegisteredSpy).not.toHaveBeenCalled();

    // Positive control: the same "not installed" from a run that worked is
    // the helper's real answer, and does reach the gate.
    fakeChild = new FakeChildProcess();
    promise = readAudioEngineStatus('C:\\userData', 'fluid');
    fakeChild.stdout.emit('data', '{"installed":false,"endpoints":[]}');
    fakeChild.emit('close', 0);
    await promise;
    expect(noteFluidEngineRegisteredSpy).toHaveBeenCalledWith(false);
  });

  it('folds a failed probe under fluid to not installed', async () => {
    isEqualizerAPOInstalledSpy.mockRejectedValueOnce(
      new Error('registry read failed'),
    );

    const promise = readAudioEngineStatus('C:\\userData', 'fluid');
    resolveChild();

    await expect(promise).resolves.toEqual(
      expect.objectContaining({ apo: { installed: false } }),
    );
  });

  it('probes Equalizer APO when the engine is apo', async () => {
    const promise = readAudioEngineStatus('C:\\userData', 'apo');
    resolveChild();
    await promise;

    expect(isEqualizerAPOInstalledSpy).toHaveBeenCalledTimes(1);
  });

  it('probes Equalizer APO when no engine has been chosen yet', async () => {
    const promise = readAudioEngineStatus('C:\\userData', null);
    resolveChild();
    await promise;

    expect(isEqualizerAPOInstalledSpy).toHaveBeenCalledTimes(1);
  });

  describe('whether an engine update is ready', () => {
    const DLL = path.resolve('Program Files', 'FluidEQ Engine', ENGINE_DLL);

    const answer = (document: object) => {
      fakeChild.stdout.emit('data', JSON.stringify(document));
      fakeChild.emit('close', 0);
    };

    it('says so when the installed engine is not the one this app carries', async () => {
      planEngineUpdateSpy.mockResolvedValue({
        kind: 'stale',
        files: [ENGINE_DLL],
      });

      const promise = readAudioEngineStatus('C:\\userData', 'fluid');
      answer({ installed: true, dllPath: DLL, endpoints: [] });
      const status = await promise;

      expect(status.fluidUpdateReady).toBe(true);
      // Against the folder Windows loads the engine from, which is the one
      // the helper read off the registration.
      expect(planEngineUpdateSpy).toHaveBeenCalledWith(
        expect.any(String),
        path.dirname(DLL),
      );
    });

    it('says no once the installed engine is this build', async () => {
      const promise = readAudioEngineStatus('C:\\userData', 'fluid');
      answer({ installed: true, dllPath: DLL, endpoints: [] });

      expect((await promise).fluidUpdateReady).toBe(false);
    });

    it('never compares anything on a machine without the engine', async () => {
      const promise = readAudioEngineStatus('C:\\userData', 'fluid');
      answer({ installed: false, dllPath: DLL, endpoints: [] });

      expect((await promise).fluidUpdateReady).toBe(false);
      expect(planEngineUpdateSpy).not.toHaveBeenCalled();
    });

    it('says no, rather than failing the whole status, when the comparison throws', async () => {
      planEngineUpdateSpy.mockRejectedValue(new Error('EACCES'));

      const promise = readAudioEngineStatus('C:\\userData', 'fluid');
      answer({ installed: true, dllPath: DLL, endpoints: [] });
      const status = await promise;

      expect(status.fluidUpdateReady).toBe(false);
      expect(status.fluid.installed).toBe(true);
    });
  });

  it('resolves apo.installed:false instead of rejecting when the registry probe fails', async () => {
    isEqualizerAPOInstalledSpy.mockRejectedValueOnce(
      new Error('registry read failed'),
    );

    const promise = readAudioEngineStatus('C:\\userData', 'apo');
    resolveChild();

    await expect(promise).resolves.toEqual(
      expect.objectContaining({ apo: { installed: false } }),
    );
  });
});
