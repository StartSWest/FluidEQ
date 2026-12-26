/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

/**
 * The looks a signed-in member wears, told to the server for FluidEQ's maker
 * (premium 0179, Ivan, 2026-12-20: "así mismo como lo estamos haciendo para
 * las escenas"): only when what the window wears differs from what the
 * server last kept for that account, one report at a time with only the
 * newest after it, never for an account other than the one the window
 * spoke under, never signed out. Each "nothing sent" stands beside the same
 * case sending, its control.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type { IAccountConfig } from '../../../common/accountConfig';
import {
  OWN_LOOKS_ONLY,
  readWornLooks,
  type TWornLooks,
} from '../../../common/wornLooks';
import type { IAccountState } from '../../../main/account/session';
import { createWornLookReporter } from '../../../main/plus/wornLookReport';
import {
  createWornLooksSent,
  type IWornLooksSent,
} from '../../../main/plus/wornLooksSent';
import { fakeResponse } from '../../utils/memberSceneFixtures';

const config: IAccountConfig = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: 'anon',
  apiUrl: 'https://project.supabase.co/functions/v1',
};

const THEME: TWornLooks = {
  ...OWN_LOOKS_ONLY,
  theme: 'walnut-study',
  rack: 'walnut-study',
  knob: 'walnut-study',
};
const KNOB: TWornLooks = { ...THEME, knob: 'brass-knob' };
const SLIDER: TWornLooks = { ...KNOB, slider: 'steel-handle' };

/** A held answer: the test says when the server replies. */
interface IHeld {
  body: unknown;
  answer: (status: number) => void;
}

const world = (sent: IWornLooksSent = memorySent()) => {
  let account: string | undefined = 'member-1';
  const calls: IHeld[] = [];
  const asked: string[] = [];
  const waiting = new Map<number, (held: IHeld) => void>();
  const fetchImpl: typeof fetch = (input, init) => {
    asked.push(String(input));
    return new Promise<Response>((resolve) => {
      const held: IHeld = {
        body: JSON.parse(String(init?.body)),
        answer: (status) => resolve(fakeResponse(status, {})),
      };
      calls.push(held);
      waiting.get(calls.length - 1)?.(held);
    });
  };
  /** The call numbered `index` (from 0), once the reporter has made it. */
  const call = (index: number): Promise<IHeld> =>
    new Promise<IHeld>((resolve) => {
      const made = calls[index];
      if (made) {
        resolve(made);
      } else {
        waiting.set(index, resolve);
      }
    });
  const state = (): IAccountState => ({
    status: account ? 'signed-in' : 'signed-out',
    ...(account ? { identity: { id: account } } : {}),
  });
  const reporter = createWornLookReporter({
    config,
    session: { state, accessToken: async () => 'token' },
    sent,
    fetchImpl,
  });
  return {
    reporter,
    calls,
    call,
    asked,
    sent,
    signIn: (id: string | undefined) => {
      account = id;
    },
  };
};

function memorySent(): IWornLooksSent {
  const held = new Map<string, TWornLooks>();
  return {
    read: (id) => held.get(id),
    write: (id, worn) => {
      held.set(id, worn);
    },
  };
}

describe('the looks worn, told to the server', () => {
  it('tells the server what is worn, every place, on its own call', async () => {
    const { reporter, call, asked, sent } = world();
    const done = reporter.report(THEME);
    const made = await call(0);
    expect(asked).toEqual([
      'https://project.supabase.co/rest/v1/rpc/record_worn_looks',
    ]);
    expect(made.body).toEqual({ p_worn: THEME });
    made.answer(204);
    await done;
    expect(sent.read('member-1')).toEqual(THEME);
  });

  it('sends nothing the server already keeps: a second window, the Store answering again', async () => {
    const { reporter, calls, call } = world();
    const first = reporter.report(THEME);
    (await call(0)).answer(204);
    await first;
    await reporter.report({ ...THEME });
    expect(calls).toHaveLength(1);
    // The control: a change is sent.
    const changed = reporter.report(KNOB);
    const made = await call(1);
    expect(made.body).toEqual({ p_worn: KNOB });
    made.answer(204);
    await changed;
  });

  it('sends nothing at a launch that wears what the server was last told', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'worn-looks-'));
    try {
      const before = world(createWornLooksSent(dir));
      const first = before.reporter.report(THEME);
      (await before.call(0)).answer(204);
      await first;
      // The next session, from the same folder.
      const after = world(createWornLooksSent(dir));
      await after.reporter.report(THEME);
      expect(after.calls).toHaveLength(0);
      const changed = after.reporter.report(KNOB);
      (await after.call(0)).answer(204);
      await changed;
      expect(after.calls).toHaveLength(1);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('holds what comes meanwhile and sends only the newest after the first', async () => {
    const { reporter, calls, call, sent } = world();
    const first = reporter.report(THEME);
    const made = await call(0);
    reporter.report(KNOB).catch(() => undefined);
    const last = reporter.report(SLIDER);
    expect(calls).toHaveLength(1);
    made.answer(204);
    const next = await call(1);
    expect(next.body).toEqual({ p_worn: SLIDER });
    next.answer(204);
    await Promise.all([first, last]);
    expect(calls).toHaveLength(2);
    expect(sent.read('member-1')).toEqual(SLIDER);
  });

  it('keeps nothing as told when the server refuses it, and sends it again when the window says it again', async () => {
    const { reporter, calls, call, sent } = world();
    const refused = reporter.report(THEME);
    (await call(0)).answer(400);
    await refused;
    expect(calls).toHaveLength(1);
    expect(sent.read('member-1')).toBeUndefined();
    const again = reporter.report(THEME);
    (await call(1)).answer(204);
    await again;
    expect(sent.read('member-1')).toEqual(THEME);
  });

  it('never throws to the window, offline or not', async () => {
    const sent = memorySent();
    const reporter = createWornLookReporter({
      config,
      session: {
        state: () => ({ status: 'signed-in', identity: { id: 'member-1' } }),
        accessToken: async () => 'token',
      },
      sent,
      fetchImpl: async () => {
        throw new TypeError('offline');
      },
    });
    await expect(reporter.report(THEME)).resolves.toBeUndefined();
    expect(sent.read('member-1')).toBeUndefined();
  });

  it('sends nothing signed out, or with no account configured', async () => {
    const signedOut = world();
    signedOut.signIn(undefined);
    await signedOut.reporter.report(THEME);
    expect(signedOut.calls).toHaveLength(0);

    const calls: unknown[] = [];
    const unconfigured = createWornLookReporter({
      config: { ...config, supabaseUrl: '' },
      session: {
        state: () => ({ status: 'signed-in', identity: { id: 'member-1' } }),
        accessToken: async () => 'token',
      },
      sent: memorySent(),
      fetchImpl: async (input) => {
        calls.push(input);
        return fakeResponse(204, {});
      },
    });
    await unconfigured.report(THEME);
    expect(calls).toHaveLength(0);

    // The control: signed in, it is sent.
    signedOut.signIn('member-1');
    const sending = signedOut.reporter.report(THEME);
    (await signedOut.call(0)).answer(204);
    await sending;
    expect(signedOut.calls).toHaveLength(1);
  });

  it('never sends one account’s looks under the next', async () => {
    const { reporter, calls, call, signIn, sent } = world();
    const first = reporter.report(THEME);
    const made = await call(0);
    // Said meanwhile under member-1, then another account signs in.
    reporter.report(KNOB).catch(() => undefined);
    signIn('member-2');
    reporter.forgetWindow();
    made.answer(204);
    await first;
    expect(calls).toHaveLength(1);
    expect(sent.read('member-2')).toBeUndefined();
    // What the window says under member-2 is member-2's.
    const theirs = reporter.report(SLIDER);
    (await call(1)).answer(204);
    await theirs;
    expect(sent.read('member-2')).toEqual(SLIDER);
  });
});

describe('a report said as another account signs in', () => {
  it('is not sent under the account that signed in while its token came', async () => {
    let account = 'member-1';
    let giveToken: (token: string) => void = () => {};
    const calls: unknown[] = [];
    const sent = memorySent();
    const reporter = createWornLookReporter({
      config,
      session: {
        state: () => ({ status: 'signed-in', identity: { id: account } }),
        accessToken: () =>
          new Promise<string>((resolve) => {
            giveToken = resolve;
          }),
      },
      sent,
      fetchImpl: async (input) => {
        calls.push(input);
        return fakeResponse(204, {});
      },
    });
    const said = reporter.report(THEME);
    account = 'member-2';
    giveToken('token');
    await said;
    expect(calls).toHaveLength(0);
    expect(sent.read('member-2')).toBeUndefined();
    // The control: said under member-2, it is member-2's.
    const theirs = reporter.report(KNOB);
    giveToken('token');
    await theirs;
    expect(calls).toHaveLength(1);
    expect(sent.read('member-2')).toEqual(KNOB);
  });
});

describe('what was last told, kept on this computer', () => {
  it('keeps each account’s apart, and reads a broken file as nothing kept', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'worn-sent-'));
    try {
      const sent = createWornLooksSent(dir);
      sent.write('member-1', THEME);
      sent.write('member-2', KNOB);
      expect(sent.read('member-1')).toEqual(THEME);
      expect(sent.read('member-2')).toEqual(KNOB);
      expect(sent.read('member-3')).toBeUndefined();
      fs.writeFileSync(path.join(dir, 'worn-looks-sent.json'), '{"member-1":');
      expect(sent.read('member-1')).toBeUndefined();
      fs.writeFileSync(
        path.join(dir, 'worn-looks-sent.json'),
        JSON.stringify({ 'member-1': { theme: 'Not An Id' } }),
      );
      expect(sent.read('member-1')).toBeUndefined();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('keeps at most sixty-four accounts, the longest away forgotten first', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'worn-bound-'));
    try {
      const sent = createWornLooksSent(dir);
      Array.from({ length: 65 }, (_, index) => `member-${index}`).forEach(
        (id) => sent.write(id, THEME),
      );
      expect(sent.read('member-0')).toBeUndefined();
      expect(sent.read('member-1')).toEqual(THEME);
      expect(sent.read('member-64')).toEqual(THEME);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('the shape the window says and the server takes', () => {
  it('takes every place with a look id or null, and nothing else', () => {
    expect(readWornLooks(THEME)).toEqual(THEME);
    expect(readWornLooks(OWN_LOOKS_ONLY)).toEqual(OWN_LOOKS_ONLY);
    const { knob, ...missing } = THEME;
    expect(knob).toBe('walnut-study');
    [
      missing,
      { ...THEME, window: null },
      { ...THEME, theme: 'Walnut' },
      { ...THEME, theme: 3 },
      { ...THEME, theme: undefined },
      [],
      null,
      'walnut-study',
    ].forEach((bad) => expect(readWornLooks(bad)).toBeUndefined());
  });
});
