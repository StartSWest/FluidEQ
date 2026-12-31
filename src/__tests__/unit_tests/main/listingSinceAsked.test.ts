/** @jest-environment node */
import {
  askSince,
  readNewRows,
  withNewRows,
  type IKeptRows,
} from '../../../main/plus/listingSince';

const kept = (): IKeptRows => {
  const read = readNewRows({
    rev: 1,
    rows: [{ id: 'a', tag: 't-a', n: 1 }],
    gone: [],
    likes: { tag: 'l1', of: {} },
  });
  if (!read) {
    throw new Error('not an answer');
  }
  return withNewRows(undefined, read);
};

const likesOf = (held: IKeptRows | undefined) =>
  held?.likes ? { p_likes: held.likes.tag } : {};

/** A server that answers in turn, and what it was asked. */
const serverOf = (...answers: Response[]) => {
  const bodies: Record<string, unknown>[] = [];
  return {
    bodies,
    post: async (body: Record<string, unknown>) => {
      bodies.push(body);
      return answers[bodies.length - 1];
    },
  };
};

const nothingNew = () => Response.json({ rev: 1, rows: [], gone: [] });

describe('asking what is new since what is held', () => {
  it('says what it holds and keeps it when nothing is new', async () => {
    const server = serverOf(nothingNew());
    const outcome = await askSince(server.post, kept(), likesOf);
    expect(server.bodies).toEqual([{ p_have: { a: 't-a' }, p_likes: 'l1' }]);
    expect(outcome).toEqual({ ok: true, kept: kept() });
  });

  it('asks for all of it with nothing held', async () => {
    const server = serverOf(
      Response.json({ rev: 4, rows: [{ id: 'z', tag: 't' }], gone: [] }),
    );
    const outcome = await askSince(server.post, undefined, likesOf);
    expect(server.bodies).toEqual([{ p_have: {} }]);
    expect(outcome).toEqual({
      ok: true,
      kept: { rev: 4, rows: { z: { tag: 't', row: { id: 'z' } } } },
    });
  });

  it('asks for all of it, once, when what it holds is not taken', async () => {
    const refusal = () =>
      Response.json({ message: 'have_not_valid' }, { status: 400 });
    const server = serverOf(
      refusal(),
      Response.json({ rev: 4, rows: [{ id: 'z', tag: 't' }], gone: [] }),
    );
    const outcome = await askSince(server.post, kept(), likesOf);
    expect(server.bodies[1]).toEqual({ p_have: {} });
    // And nothing of before is kept with it.
    expect(outcome.ok && Object.keys(outcome.kept.rows)).toEqual(['z']);

    const stubborn = serverOf(refusal(), refusal());
    expect(await askSince(stubborn.post, kept())).toEqual({
      ok: false,
      reason: 'server',
    });
    expect(stubborn.bodies).toHaveLength(2);
  });

  it.each([
    [404, 'server'],
    [401, 'signed-out'],
    [403, 'signed-out'],
    [402, 'server'],
    [429, 'server'],
    [503, 'server'],
  ])('reads a %i as %s', async (status, reason) => {
    const server = serverOf(new Response('{}', { status }));
    expect(await askSince(server.post, kept())).toEqual({ ok: false, reason });
  });

  it('knows a server that has no such question from one that is not there', async () => {
    const server = serverOf(
      Response.json({ code: 'PGRST202' }, { status: 404 }),
    );
    expect(await askSince(server.post, kept())).toEqual({
      ok: false,
      reason: 'unknown',
    });
  });

  it('tells being offline from an answer that is none', async () => {
    expect(
      await askSince(() => Promise.reject(new TypeError('failed')), kept()),
    ).toEqual({ ok: false, reason: 'offline' });
    expect(await askSince(async () => new Response('<html>'), kept())).toEqual({
      ok: false,
      reason: 'server',
    });
    expect(await askSince(async () => Response.json([]), kept())).toEqual({
      ok: false,
      reason: 'server',
    });
  });
});
