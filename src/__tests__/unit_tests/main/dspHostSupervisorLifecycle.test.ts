/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The DSP host's start, requests and stop are decided by the process, never by
 * a clock.
 *
 * There used to be three deadlines here — five seconds for the handshake, five
 * for every acknowledgement, two for a shutdown before a kill. Each test holds
 * that no timer is started, that the wait does not end by itself (the null),
 * and that the event which now ends it does (the positive control).
 */

import { EventEmitter } from 'events';
import { PassThrough } from 'stream';
import {
  ACK_BYTES,
  COMMAND_BYTES,
  HANDSHAKE_BYTES,
  HOST_COMMANDS,
  HOST_STATUS,
  HOST_WIRE_PROTOCOL_VERSION,
  MAGIC_ACK,
  MAGIC_HANDSHAKE,
  MAGIC_TELEMETRY,
  TELEMETRY_BYTES,
} from '../../../main/dspHost/wire';
import { ANALYSIS_HEADER_BYTES } from '../../../common/dsp/analysisWire';

interface IFakeHost extends EventEmitter {
  stdin: PassThrough;
  stdout: PassThrough;
  stderr: PassThrough;
  pid: number;
  kill: jest.Mock;
}

const hosts: IFakeHost[] = [];

jest.mock('child_process', () => ({
  spawn: jest.fn(() => {
    // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports -- inside a hoisted factory
    const stream = require('stream') as typeof import('stream');
    // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports -- inside a hoisted factory
    const events = require('events') as typeof import('events');
    const host = Object.assign(new events.EventEmitter(), {
      stdin: new stream.PassThrough(),
      stdout: new stream.PassThrough(),
      stderr: new stream.PassThrough(),
      pid: 4242,
      kill: jest.fn(),
    });
    hosts.push(host as unknown as IFakeHost);
    return host;
  }),
}));

// The fake host's pid is a number some real process may hold: the priority
// call is recorded here and never reaches Windows (`dspHostPriority.test.ts`).
const mockRaisedPids: (number | undefined)[] = [];
jest.mock('../../../main/dspHost/dspHostPriority', () => ({
  raiseDspHostPriority: (pid: number | undefined) => {
    mockRaisedPids.push(pid);
  },
}));

// eslint-disable-next-line import/first -- the process boundary is installed first
import { DspHostSupervisor } from '../../../main/dspHost/supervisor';

const PARAMETERS = 12;

const handshake = (): Buffer => {
  const frame = Buffer.alloc(HANDSHAKE_BYTES);
  frame.writeUInt32LE(MAGIC_HANDSHAKE, 0);
  frame.writeUInt32LE(HOST_WIRE_PROTOCOL_VERSION, 4);
  frame.writeUInt32LE(PARAMETERS, 16);
  frame.writeUInt32LE(ANALYSIS_HEADER_BYTES, 20);
  return frame;
};

const ack = (
  requestId: number,
  status: number = HOST_STATUS.applied,
): Buffer => {
  const frame = Buffer.alloc(ACK_BYTES);
  frame.writeUInt32LE(MAGIC_ACK, 0);
  frame.writeUInt16LE(status, 6);
  frame.writeUInt32LE(requestId, 8);
  return frame;
};

/** Every command the supervisor has written to the host so far. */
const commandsTo = (host: IFakeHost): Array<{ id: number; kind: number }> => {
  const written: Buffer[] = [];
  let chunk: unknown = host.stdin.read();
  while (chunk !== null) {
    if (Buffer.isBuffer(chunk)) {
      written.push(chunk);
    }
    chunk = host.stdin.read();
  }
  const bytes = Buffer.concat(written);
  const commands: Array<{ id: number; kind: number }> = [];
  for (let at = 0; at + COMMAND_BYTES <= bytes.length; at += COMMAND_BYTES) {
    commands.push({
      kind: bytes.readUInt16LE(at + 6),
      id: bytes.readUInt32LE(at + 8),
    });
  }
  return commands;
};

/**
 * Lets the streams and promises run to rest: a few turns of the real event
 * loop, taken before the fake timers replace `setImmediate`, so nothing here
 * is counted as a timer of the code under test.
 */
const nextTurn = setImmediate;
const settle = async () => {
  for (let turn = 0; turn < 5; turn += 1) {
    // eslint-disable-next-line no-await-in-loop -- one turn of the loop at a time
    await new Promise<void>((resolve) => {
      nextTurn(resolve);
    });
  }
};

const supervisor = () =>
  new DspHostSupervisor({
    executablePath: 'fluideq-dsp-host',
    roomHeadsDir: 'heads',
    expectedParameterCount: PARAMETERS,
  });

const started = async () => {
  const host = supervisor();
  const starting = host.start();
  const child = hosts[hosts.length - 1];
  child.stdout.write(handshake());
  await expect(starting).resolves.toBe(true);
  return { host, child };
};

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
  hosts.length = 0;
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the handshake', () => {
  it('is waited for with no deadline, and a host that closes its output without one is let go and counted as a crash', async () => {
    const host = supervisor();
    let answer: boolean | undefined;
    host.start().then((ready) => {
      answer = ready;
      return ready;
    });
    await settle();
    expect(jest.getTimerCount()).toBe(0);
    expect(answer).toBeUndefined();
    const [first] = hosts;
    first.stdout.end();
    await settle();
    // Made to go, and not judged before its exit arrives: refused here as a
    // failed handshake, a restarted host that died starting ended the
    // supervisor with no retry.
    expect(first.kill).toHaveBeenCalled();
    expect(answer).toBeUndefined();
    first.emit('close', 1, null);
    await settle();
    expect(answer).toBe(false);
    // The exit was a crash, and the budget brings a host back.
    expect(hosts).toHaveLength(2);
    expect(host.getState()).not.toBe('failed');
    expect(jest.getTimerCount()).toBe(0);
  });

  it('is taken whenever it arrives', async () => {
    const { host } = await started();
    expect(host.getState()).toBe('ready');
    expect(jest.getTimerCount()).toBe(0);
  });
});

describe("the host's priority", () => {
  it('is raised above normal the moment the host is spawned, before its handshake', async () => {
    mockRaisedPids.length = 0;
    const host = supervisor();
    const starting = host.start();
    // Before the handshake: the host's threads start at the class it is given.
    expect(mockRaisedPids).toEqual([4242]);
    hosts[hosts.length - 1].stdout.write(handshake());
    await expect(starting).resolves.toBe(true);
    expect(mockRaisedPids).toEqual([4242]);
  });
});

describe('a request', () => {
  it('waits for its acknowledgement with no deadline', async () => {
    const { host, child } = await started();
    let opened: boolean | undefined;
    host.openDevice().then((applied) => {
      opened = applied;
      return applied;
    });
    await settle();
    expect(jest.getTimerCount()).toBe(0);
    expect(opened).toBeUndefined();
    const [request] = commandsTo(child);
    expect(request.kind).toBe(HOST_COMMANDS.start);
    child.stdout.write(ack(request.id));
    await settle();
    expect(opened).toBe(true);
  });

  it('is refused when the host exits before answering', async () => {
    const { host, child } = await started();
    const opening = host.openDevice();
    await settle();
    child.emit('close', 1, null);
    await expect(opening).rejects.toThrow('the DSP host exited');
  });
});

/** One telemetry frame of a host that has opened its device `times` times. */
const telemetry = (times: number): Buffer => {
  const frame = Buffer.alloc(TELEMETRY_BYTES);
  frame.writeUInt32LE(MAGIC_TELEMETRY, 0);
  frame.writeUInt32LE(times, 28);
  return frame;
};

describe('the device generation the window follows', () => {
  it('moves on when a host dies, though the next counts from zero again', async () => {
    const seen: number[] = [];
    const host = new DspHostSupervisor({
      executablePath: 'fluideq-dsp-host',
      roomHeadsDir: 'heads',
      expectedParameterCount: PARAMETERS,
      onTelemetry: ({ deviceGeneration }) => seen.push(deviceGeneration),
    });
    const starting = host.start();
    const [first] = hosts;
    first.stdout.write(handshake());
    await starting;
    first.stdout.write(telemetry(0));
    first.stdout.write(telemetry(1));
    await settle();
    first.emit('close', 3, null);
    await settle();
    const [, second] = hosts;
    second.stdout.write(handshake());
    second.stdout.write(telemetry(0));
    second.stdout.write(telemetry(1));
    await settle();
    expect(seen).toEqual([0, 1, 2, 3]);
  });

  it('stays where it was over a stop that was asked for', async () => {
    const seen: number[] = [];
    const host = new DspHostSupervisor({
      executablePath: 'fluideq-dsp-host',
      roomHeadsDir: 'heads',
      expectedParameterCount: PARAMETERS,
      onTelemetry: ({ deviceGeneration }) => seen.push(deviceGeneration),
    });
    const starting = host.start();
    hosts[0].stdout.write(handshake());
    await starting;
    hosts[0].stdout.write(telemetry(0));
    await settle();
    const stopping = host.stop();
    hosts[0].emit('close', 0, null);
    await stopping;
    const again = host.start();
    hosts[1].stdout.write(handshake());
    await again;
    hosts[1].stdout.write(telemetry(0));
    await settle();
    // Nothing was lost, so nothing has to be cued again.
    expect(seen).toEqual([0, 0]);
  });
});

describe("the channels of a song's meter", () => {
  /** Answers every command written to the host, until it writes no more. */
  const answerAll = async (child: IFakeHost): Promise<number[]> => {
    const kinds: number[] = [];
    for (;;) {
      // eslint-disable-next-line no-await-in-loop -- each command waits for the answer before it
      await settle();
      const commands = commandsTo(child);
      if (commands.length === 0) {
        return kinds;
      }
      commands.forEach(({ kind, id }) => {
        kinds.push(kind);
        child.stdout.write(ack(id));
      });
    }
  };

  it('are asked for again of the host that comes back after a crash', async () => {
    const { host, child } = await started();
    const asking = host.setChannelLevels(true);
    expect(await answerAll(child)).toEqual([HOST_COMMANDS.setChannelLevels]);
    await expect(asking).resolves.toBe(true);
    child.emit('close', 3, null);
    await settle();
    hosts[1].stdout.write(handshake());
    expect(await answerAll(hosts[1])).toContain(HOST_COMMANDS.setChannelLevels);
  });

  it('are not, once nobody shows them', async () => {
    const { host, child } = await started();
    const asking = host.setChannelLevels(true);
    await answerAll(child);
    await asking;
    const letting = host.setChannelLevels(false);
    await answerAll(child);
    await letting;
    child.emit('close', 3, null);
    await settle();
    hosts[1].stdout.write(handshake());
    expect(await answerAll(hosts[1])).not.toContain(
      HOST_COMMANDS.setChannelLevels,
    );
  });

  it('are gone without where the host is one from before them', async () => {
    const { host, child } = await started();
    const asking = host.setChannelLevels(true);
    await settle();
    const [{ id }] = commandsTo(child);
    child.stdout.write(ack(id, HOST_STATUS.unsupported));
    await expect(asking).resolves.toBe(false);
    expect(host.getState()).toBe('ready');
  });
});

describe('stop', () => {
  it('asks the host to leave, closes its input, and waits for it to go — no clock, no kill', async () => {
    const { host, child } = await started();
    let stopped = false;
    host.stop().then(() => {
      stopped = true;
      return stopped;
    });
    await settle();
    const commands = commandsTo(child);
    expect(commands.map(({ kind }) => kind)).toEqual([HOST_COMMANDS.shutdown]);
    expect(child.stdin.writableEnded).toBe(true);
    expect(jest.getTimerCount()).toBe(0);
    // Acknowledged is not gone: the host still has its endpoint to close.
    child.stdout.write(ack(commands[0].id));
    await settle();
    expect(stopped).toBe(false);
    child.emit('close', 0, null);
    await settle();
    expect(stopped).toBe(true);
    expect(child.kill).not.toHaveBeenCalled();
    expect(host.getState()).toBe('stopped');
  });

  it('finishes when a host that never acknowledged exits on the end of its input', async () => {
    const { host, child } = await started();
    const stopping = host.stop();
    await settle();
    expect(child.stdin.writableEnded).toBe(true);
    child.emit('close', 0, null);
    await expect(stopping).resolves.toBeUndefined();
    expect(child.kill).not.toHaveBeenCalled();
  });
});
