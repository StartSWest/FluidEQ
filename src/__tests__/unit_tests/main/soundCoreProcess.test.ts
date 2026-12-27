/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Main starting the sound core and speaking to it. `FluidEQ-Core.exe` is
 * stood in for as what main sees of it: a program that says `ready` on its
 * output, and a pipe that says hello. Every way it can fail to be there has
 * to leave main with `undefined`, which is main holding the engine's line
 * itself, and never with a promise that does not settle: this is awaited
 * before the window is made.
 */

import { EventEmitter } from 'events';
import {
  ISoundCoreChild,
  ISoundCoreSocket,
  startSoundCoreProcess,
} from '../../../main/soundCore/coreProcess';
import {
  keyLine,
  recipeLine,
  soundCorePipe,
} from '../../../main/soundCore/coreWire';

/** The program as main sees it: an output that speaks, then ends. */
const fakeChild = () => {
  const output = Object.assign(new EventEmitter(), { destroy: jest.fn() });
  return Object.assign(new EventEmitter(), {
    stdout: output as unknown as ISoundCoreChild['stdout'],
    unref: jest.fn(),
    says: (text: string) => output.emit('data', Buffer.from(text)),
    ends: () => output.emit('end'),
  });
};

class FakeSocket extends EventEmitter implements ISoundCoreSocket {
  written: string[] = [];

  write = (text: string) => this.written.push(text);

  destroy = jest.fn(() => {
    this.emit('close');
  });

  says(text: string) {
    this.emit('data', Buffer.from(text));
  }
}

const OPTIONS = {
  executable: 'C:\\FluidEQ\\resources\\native\\FluidEQ-Core.exe',
  key: '0123456789abcdef0123456789abcdef',
  mainPid: 4242,
  ownerPipe: '\\\\.\\pipe\\FluidEQ-Engine-Owner',
};

const RECIPE = {
  configDir: 'C:\\engine\\config',
  rootName: 'fluideq.txt',
  rootText: 'off',
  removeNames: ['fluideq-dsp.txt'],
  removePrefixes: ['fluideq-dsp-'],
};

/** A core that starts, and the socket main connects to once it is ready. */
const aCore = () => {
  const child = fakeChild();
  const socket = new FakeSocket();
  let connectedTo: string | undefined;
  let sayConnected: () => void = () => undefined;
  const connected = new Promise<void>((resolve) => {
    sayConnected = resolve;
  });
  const start = jest.fn(() => child);
  const connect = jest.fn((pipe: string) => {
    connectedTo = pipe;
    sayConnected();
    return socket;
  });
  return {
    child,
    socket,
    start,
    connect,
    connected,
    connectedTo: () => connectedTo,
  };
};

/** Started, ready, connected and greeted. */
const aRunningCore = async (hello: string) => {
  const core = aCore();
  const starting = startSoundCoreProcess(OPTIONS, core);
  core.child.says('ready\n');
  await core.connected;
  core.socket.says(hello);
  const link = await starting;
  if (!link) {
    throw new Error('the core did not come up');
  }
  return { ...core, link };
};

describe('starting the sound core', () => {
  it('starts it for this FluidEQ, waits for ready, and is greeted on its pipe', async () => {
    const core = await aRunningCore(
      '{"type":"hello","pid":77,"ownerPipe":true}\n',
    );

    expect(core.start).toHaveBeenCalledWith(OPTIONS.executable, [
      '--key',
      OPTIONS.key,
      '--main',
      '4242',
      '--owner-pipe',
      OPTIONS.ownerPipe,
    ]);
    expect(core.connectedTo()).toBe(soundCorePipe(OPTIONS.key));
    expect(core.link.pid).toBe(77);
    expect(core.link.holdsEngineLine).toBe(true);
    // This hello is an older core's: it does not say it holds keys.
    expect(core.link.holdsKeys).toBe(false);
    // It outlives main by a moment, and says nothing more on its output.
    expect(core.child.unref).toHaveBeenCalled();
    expect(core.child.stdout.destroy).toHaveBeenCalled();
  });

  it('never connects to a core that ended before it was ready', async () => {
    const core = aCore();
    const starting = startSoundCoreProcess(OPTIONS, core);
    core.child.ends();

    expect(await starting).toBeUndefined();
    expect(core.connect).not.toHaveBeenCalled();
  });

  it('takes a first line that is not ready for a core that is not there', async () => {
    const core = aCore();
    const starting = startSoundCoreProcess(OPTIONS, core);
    core.child.says('usage: FluidEQ-Core --key\n');

    expect(await starting).toBeUndefined();
    expect(core.connect).not.toHaveBeenCalled();
  });

  it('is undefined when Windows refuses to start it', async () => {
    const start = jest.fn(() => {
      throw new Error('spawn EACCES');
    });
    const connect = jest.fn();

    expect(
      await startSoundCoreProcess(OPTIONS, { start, connect }),
    ).toBeUndefined();
    expect(connect).not.toHaveBeenCalled();
  });

  it('is undefined when the program cannot be run at all', async () => {
    const core = aCore();
    const starting = startSoundCoreProcess(OPTIONS, core);
    core.child.emit('error', new Error('spawn ENOENT'));

    expect(await starting).toBeUndefined();
  });

  it('is undefined when its line ends before it has said hello', async () => {
    const core = aCore();
    const starting = startSoundCoreProcess(OPTIONS, core);
    core.child.says('ready\n');
    await core.connected;
    core.socket.emit('close');

    expect(await starting).toBeUndefined();
  });
});

describe('speaking to the sound core', () => {
  it('sends the quit recipe, and that there is none', async () => {
    const { link, socket } = await aRunningCore(
      '{"type":"hello","pid":77,"ownerPipe":true}\n',
    );

    link.setRecipe(RECIPE);
    link.setRecipe(undefined);

    expect(socket.written).toEqual([recipeLine(RECIPE), '{"type":"recipe"}\n']);
  });

  it('reads a hello that arrives in pieces', async () => {
    const core = aCore();
    const starting = startSoundCoreProcess(OPTIONS, core);
    core.child.says('rea');
    core.child.says('dy\n');
    await core.connected;
    core.socket.says('{"type":"hel');
    core.socket.says('lo","pid":5,"ownerPipe":false}\n');

    const link = await starting;
    expect(link?.pid).toBe(5);
    expect(link?.holdsEngineLine).toBe(false);
  });

  it('hears the engine line taken up after another FluidEQ let it go', async () => {
    const { link, socket } = await aRunningCore(
      '{"type":"hello","pid":77,"ownerPipe":false}\n',
    );
    const taken = jest.fn();
    link.onEngineLineTaken(taken);
    expect(link.holdsEngineLine).toBe(false);

    socket.says('{"type":"owner"}\n');

    expect(taken).toHaveBeenCalledTimes(1);
    expect(link.holdsEngineLine).toBe(true);
  });

  it('knows the line is held when the core says so in the same breath as hello', async () => {
    // Nobody can be listening yet: main reads it from the link it is handed.
    const { link } = await aRunningCore(
      '{"type":"hello","pid":77,"ownerPipe":false}\n{"type":"owner"}\n',
    );

    expect(link.holdsEngineLine).toBe(true);
  });

  it('says once that the core was lost, and writes to it no more', async () => {
    const { link, socket } = await aRunningCore(
      '{"type":"hello","pid":77,"ownerPipe":true}\n',
    );
    const lost = jest.fn();
    link.onLost(lost);

    socket.emit('error', new Error('read EPIPE'));
    socket.emit('close');
    socket.emit('close');
    link.setRecipe(RECIPE);

    expect(lost).toHaveBeenCalledTimes(1);
    expect(socket.written).toEqual([]);
  });

  it('asks for a key, and is answered whether it is held', async () => {
    const { link, socket } = await aRunningCore(
      '{"type":"hello","pid":77,"ownerPipe":true,"keys":true}\n',
    );
    expect(link.holdsKeys).toBe(true);
    const key = { modifiers: 6, key: 69 };

    const first = link.holdKey('power', key);
    const second = link.holdKey('power', undefined);
    expect(socket.written).toEqual([
      keyLine('power', key),
      keyLine('power', undefined),
    ]);
    // Each ask gets its own answer, in the order they were made.
    socket.says('{"type":"key","name":"power","held":true}\n');
    socket.says('{"type":"key","name":"power","held":false}\n');

    expect(await first).toBe(true);
    expect(await second).toBe(false);
  });

  it('keeps the answers of two keys apart by their names', async () => {
    const { link, socket } = await aRunningCore(
      '{"type":"hello","pid":77,"ownerPipe":true}\n',
    );

    const power = link.holdKey('power', { modifiers: 6, key: 69 });
    const other = link.holdKey('other', { modifiers: 2, key: 70 });
    socket.says('{"type":"key","name":"other","held":false}\n');
    socket.says('{"type":"key","name":"power","held":true}\n');

    expect(await power).toBe(true);
    expect(await other).toBe(false);
  });

  it('says each press of a key by its name', async () => {
    const { link, socket } = await aRunningCore(
      '{"type":"hello","pid":77,"ownerPipe":true}\n',
    );
    const pressed = jest.fn();
    link.onKeyPressed(pressed);

    socket.says('{"type":"pressed","name":"power"}\n');
    socket.says('{"type":"pressed","name":"power"}\n');

    expect(pressed.mock.calls).toEqual([['power'], ['power']]);
  });

  it('leaves nobody waiting on a key when the core goes', async () => {
    const { link, socket } = await aRunningCore(
      '{"type":"hello","pid":77,"ownerPipe":true}\n',
    );

    const asked = link.holdKey('power', { modifiers: 6, key: 69 });
    socket.emit('close');

    expect(await asked).toBe(false);
    // And a key asked for after it has gone is not held, and not asked for.
    const written = socket.written.length;
    expect(await link.holdKey('power', { modifiers: 6, key: 69 })).toBe(false);
    expect(socket.written.length).toBe(written);
  });

  it('drops a line that goes on for ever', async () => {
    const { socket } = await aRunningCore(
      '{"type":"hello","pid":77,"ownerPipe":true}\n',
    );

    socket.says('x'.repeat(70 * 1024));

    expect(socket.destroy).toHaveBeenCalled();
  });
});
