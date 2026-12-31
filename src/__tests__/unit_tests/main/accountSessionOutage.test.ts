/** @jest-environment node */

import type { IAccountRecord } from '../../../main/accountCredentials';
import { createAccountSession } from '../../../main/account/session';

/**
 * An account server over its quota answers 402 to everything, sign-in
 * included. An answer that says nothing about the token keeps it: signed out
 * during an outage, nobody could sign back in.
 */

const CONFIG = {
  supabaseUrl: 'https://project.supabase.co',
  supabaseAnonKey: 'sb_publishable_public-key',
  apiUrl: 'https://project.supabase.co/functions/v1',
};
const KEPT: IAccountRecord = {
  refreshToken: 'refresh-kept',
  identity: { id: 'account-a' },
};

let fetchSpy: jest.SpiedFunction<typeof fetch>;
let stored: IAccountRecord | undefined;

/** Every request from here on gets this answer, until the next call. */
const serverAnswers = (status: number, body: string) =>
  fetchSpy.mockImplementation(async () => new Response(body, { status }));

const open = () =>
  createAccountSession({
    config: CONFIG,
    now: () => 1_000_000,
    openExternal: async () => undefined,
    store: {
      available: () => true,
      read: () => stored,
      write: (value) => {
        stored = value;
      },
      clear: () => {
        stored = undefined;
      },
    },
    onState: () => undefined,
  });

beforeEach(() => {
  stored = KEPT;
  fetchSpy = jest
    .spyOn(global, 'fetch')
    .mockRejectedValue(new Error('Unexpected request'));
});
afterEach(() => jest.restoreAllMocks());

const OUTAGES: [name: string, status: number, body: string][] = [
  ['402, over its quota', 402, '{"message":"exceed_egress_quota"}'],
  ['402 with the reason as a code', 402, '{"error":"exceed_egress_quota"}'],
  ['402 with a page', 402, '<html>Payment Required</html>'],
  ['402 with nothing', 402, ''],
  ['429', 429, '{}'],
  ['500', 500, '{}'],
  ['503 with a page', 503, '<html>Service Unavailable</html>'],
  ['540, paused', 540, '{"message":"Project paused"}'],
];

it.each(OUTAGES)(
  'stays signed in while the server answers %s, also after a restart',
  async (_name, status, body) => {
    serverAnswers(status, body);
    const session = open();
    await expect(session.accessToken()).rejects.toThrow(String(status));
    await expect(session.accessToken()).rejects.toThrow(String(status));
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(session.state()).toMatchObject({
      status: 'signed-in',
      identity: KEPT.identity,
      error: undefined,
    });

    const reopened = open();
    await expect(reopened.accessToken()).rejects.toThrow(String(status));
    expect(reopened.state().status).toBe('signed-in');
    expect(stored).toEqual(KEPT);
  },
);

it('renews with the token it kept once the server is back', async () => {
  serverAnswers(402, '{"message":"exceed_egress_quota"}');
  const session = open();
  await expect(session.accessToken()).rejects.toThrow('402');

  serverAnswers(
    200,
    JSON.stringify({
      access_token: 'access-new',
      refresh_token: 'refresh-new',
      expires_in: 3_600,
      user: { id: 'account-a', user_metadata: {} },
    }),
  );
  await expect(session.accessToken()).resolves.toBe('access-new');
  const [, request] = fetchSpy.mock.calls[1];
  expect(JSON.parse(String(request?.body))).toEqual({
    refresh_token: 'refresh-kept',
  });
  expect(stored?.refreshToken).toBe('refresh-new');
});

/** The control: a refusal of the token itself is still a sign-out. */
it('signs out when the token is really revoked, after an outage too', async () => {
  serverAnswers(402, '{"message":"exceed_egress_quota"}');
  const session = open();
  await expect(session.accessToken()).rejects.toThrow('402');

  serverAnswers(400, '{"error_code":"refresh_token_not_found"}');
  await expect(session.accessToken()).rejects.toMatchObject({
    failure: 'signed_out_elsewhere',
  });
  expect(session.state().status).toBe('signed-out');
  expect(stored).toBeUndefined();
});
