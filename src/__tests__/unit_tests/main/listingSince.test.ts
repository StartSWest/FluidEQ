import {
  isKeptRows,
  lookRowsOf,
  readNewRows,
  rowsInOrder,
  tagsOf,
  withNewRows,
  type IKeptRows,
} from '../../../main/plus/listingSince';

const answer = (value: unknown) => {
  const read = readNewRows(value);
  if (!read) {
    throw new Error('not an answer');
  }
  return read;
};

const whole = (): IKeptRows =>
  withNewRows(
    undefined,
    answer({
      rev: 1,
      rows: [
        { id: 'b', place: 10, tag: 't-b', price: 1 },
        { id: 'a', place: 20, tag: 't-a', price: 1 },
        { id: 'c', place: 10, tag: 't-c', kind: 'made-later' },
      ],
      gone: [],
      likes: { tag: 'l1', of: { a: [5, 2] } },
    }),
  );

describe('a list kept row by row', () => {
  it('keeps every row as it came, in the server’s order, and says their tags', () => {
    const kept = whole();
    expect(rowsInOrder(kept)).toEqual([
      { id: 'b', place: 10, price: 1 },
      { id: 'c', place: 10, kind: 'made-later' },
      { id: 'a', place: 20, price: 1 },
    ]);
    expect(tagsOf(kept)).toEqual({ a: 't-a', b: 't-b', c: 't-c' });
    expect(tagsOf(undefined)).toEqual({});
  });

  it('takes what changed and what went, and leaves the rest as it was', () => {
    const kept = withNewRows(
      whole(),
      answer({
        rev: 2,
        rows: [{ id: 'a', place: 5, tag: 't-a2', price: 3 }],
        gone: ['b'],
      }),
    );
    expect(kept.rev).toBe(2);
    expect(rowsInOrder(kept)).toEqual([
      { id: 'a', place: 5, price: 3 },
      { id: 'c', place: 10, kind: 'made-later' },
    ]);
    // Not said again, so the likes are the ones held.
    expect(kept.likes?.tag).toBe('l1');
  });

  it('says the likes as the list always did, none for a look not named', () => {
    expect(
      lookRowsOf(whole()).map(({ id, likes, recent }) => [id, likes, recent]),
    ).toEqual([
      ['b', 0, 0],
      ['c', 0, 0],
      ['a', 5, 2],
    ]);
    const { likes: _likes, ...unliked } = whole();
    expect(lookRowsOf(unliked)[0]).not.toHaveProperty('likes');
  });

  it('refuses whole an answer with a row it could not keep', () => {
    const good = { rev: 1, rows: [{ id: 'a', tag: 't' }], gone: [] };
    expect(readNewRows(good)).toBeDefined();
    expect(readNewRows({ ...good, rows: [{ id: 'a' }] })).toBeUndefined();
    expect(readNewRows({ ...good, rev: '1' })).toBeUndefined();
    expect(readNewRows({ ...good, gone: [1] })).toBeUndefined();
    expect(
      readNewRows({ ...good, likes: { tag: 't', of: { a: [1] } } }),
    ).toBeUndefined();
    expect(readNewRows([])).toBeUndefined();
  });

  it('knows a copy on disk that is not whole', () => {
    const kept: unknown = JSON.parse(JSON.stringify(whole()));
    expect(isKeptRows(kept)).toBe(true);
    expect(isKeptRows({ ...whole(), rows: { a: { row: {} } } })).toBe(false);
    expect(isKeptRows({ rows: {} })).toBe(false);
  });

  it('asks for the whole list past what the server takes', () => {
    const rows = Object.fromEntries(
      Array.from({ length: 5_001 }, (_, i) => [`${i}`, { tag: 't', row: {} }]),
    );
    expect(tagsOf({ rev: 1, rows })).toEqual({});
  });
});
