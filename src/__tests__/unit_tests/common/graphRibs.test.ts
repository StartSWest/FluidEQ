import { createGraphShape } from 'common/graphShapes';
import { getDefaultTuning } from 'common/customLooks';
import { canGraphFill, Projected } from 'common/graphStyles';

describe('rounded Ribs', () => {
  const points: Projected[] = [
    [10, 30],
    [30, 40],
    [50, 50],
  ];

  it('starts filled at full intensity with a readable release', () => {
    expect(canGraphFill('ribs')).toBe(true);
    expect(getDefaultTuning('ribs')).toMatchObject({
      filled: true,
      fillOpacity: 1,
      attackMs: 8,
      releaseMs: 180,
    });
  });

  it('closes every rounded rung and follows the measured crests', () => {
    const path = createGraphShape(points, 'ribs', 100, 3);
    const starts = path.match(/M /g) ?? [];
    expect(starts.length).toBeGreaterThan(3);
    expect(path.match(/Z/g)).toHaveLength(starts.length);
    expect(path.match(/ a /g)).toHaveLength(starts.length * 2);
    expect(path).toContain(',30.0 h');
    expect(path).not.toMatch(/NaN|Infinity/);
    expect(
      createGraphShape(
        points.map(([x]) => [x, 100]),
        'ribs',
        100,
        3,
      ),
    ).toBe('');
  });

  it('keeps the ladder on the floor still while only the top rung rides the crest', () => {
    // Laid down from the crest, every rung of a column slid when the crest
    // moved, and the moving dashes flashed over half a light window's graph.
    // The first column's rungs, as the crest under it moves.
    const rows = (crest: number) =>
      [
        ...createGraphShape(
          [[10, crest], ...points.slice(1)],
          'ribs',
          100,
          3,
        ).matchAll(/M ([\d.]+),([\d.]+)/g),
      ]
        .filter((match) => Number(match[1]) < 20)
        .map((match) => Number(match[2]));
    const before = rows(30);
    const after = rows(33);
    // The top rung is the crest's own, wherever the crest is.
    expect(before[0]).toBe(30);
    expect(after[0]).toBe(33);
    // Every rung under it stands where it stood (positive control: they are
    // there at all, and the crest's rung did move).
    expect(before.length).toBeGreaterThan(4);
    expect(after.slice(1)).toEqual(
      before.slice(1).filter((at) => at >= 33 + 9 * 0.6),
    );
    // The lowest rung sits on the floor.
    expect(Math.max(...before)).toBeGreaterThan(97.5);
    expect(Math.max(...before)).toBeLessThan(100);
  });

  it('honours spacing and remains drawable in outline mode', () => {
    const wide = createGraphShape(points, 'ribs', 100, 3, [], 0);
    const narrow = createGraphShape(points, 'ribs', 100, 3, [], 0.8);
    expect(narrow).not.toBe(wide);
    expect(narrow).not.toBe('');
  });
});
