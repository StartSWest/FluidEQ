import {
  GRID_DB,
  GRID_DBFS,
  GRID_DBFS_KEPT,
  GRID_DB_KEPT,
  dbToY,
  dbfsToY,
  figuresWithRoom,
} from 'renderer/dsp/dspEqGraphScale';

/** The height a drawing has with the response graph open under the rack, and
 * the one it has on a page of its own. */
const LOW = 92;
const TALL = 300;

const nearest = (figures: ReadonlySet<number>, toY: (one: number) => number) =>
  Math.min(
    ...[...figures].flatMap((one) =>
      [...figures]
        .filter((other) => other !== one)
        .map((other) => Math.abs(toY(one) - toY(other))),
    ),
  );

describe("an axis's figures in a low drawing", () => {
  it('names every line where there is room', () => {
    const gains = figuresWithRoom(GRID_DB_KEPT, (db) => dbToY(db, TALL));
    const levels = figuresWithRoom(GRID_DBFS_KEPT, (db) => dbfsToY(db, TALL));
    expect([...gains].sort()).toEqual([...GRID_DB].sort());
    expect([...levels].sort()).toEqual([...GRID_DBFS].sort());
  });

  it('never writes one figure over another, and keeps the one that matters', () => {
    const toGain = (db: number) => dbToY(db, LOW);
    const toLevel = (db: number) => dbfsToY(db, LOW);
    const gains = figuresWithRoom(GRID_DB_KEPT, toGain);
    const levels = figuresWithRoom(GRID_DBFS_KEPT, toLevel);
    // The control: all five together do stand over one another at this height.
    expect(nearest(new Set(GRID_DB), toGain)).toBeLessThan(12);
    expect(gains.has(0)).toBe(true);
    expect(levels.has(0)).toBe(true);
    expect(levels.size).toBeGreaterThan(1);
    expect(nearest(gains, toGain)).toBeGreaterThanOrEqual(13);
    expect(nearest(levels, toLevel)).toBeGreaterThanOrEqual(13);
  });
});
