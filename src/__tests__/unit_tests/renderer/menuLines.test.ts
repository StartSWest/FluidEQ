import { placeAcross, placeBeside } from 'renderer/widgets/menuLines';

/** A stop laid where a list of columns would lay it. */
const stopAt = (left: number, top: number, width = 260, height = 40) => {
  const stop = document.createElement('button');
  // jsdom has no DOMRect to make one with.
  const box: DOMRect = {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON: () => undefined,
  };
  stop.getBoundingClientRect = () => box;
  return stop;
};

// The search across the top, five rows in two columns, then a group of its own
// with two more:
//   0
//   1  2
//   3  4
//   5
//   6  7
const LAID = [
  stopAt(0, 0, 540, 32),
  stopAt(0, 50),
  stopAt(280, 50),
  stopAt(0, 92),
  stopAt(280, 92),
  stopAt(0, 134),
  stopAt(0, 210),
  stopAt(280, 210),
];

describe('a menu laid in columns, walked as it is seen', () => {
  it('goes straight down and straight up a column, headings between or not', () => {
    expect(placeAcross(LAID, 0, true)).toBe(1);
    expect(placeAcross(LAID, 2, true)).toBe(4);
    expect(placeAcross(LAID, 7, false)).toBe(5);
    expect(placeAcross(LAID, 6, false)).toBe(5);
    expect(placeAcross(LAID, 1, false)).toBe(0);
  });

  it('takes the last row there is where the column ends short', () => {
    // Under 4 the line holds one row, in the other column.
    expect(placeAcross(LAID, 4, true)).toBe(5);
  });

  it('says there is nothing past either end', () => {
    expect(placeAcross(LAID, 7, true)).toBeUndefined();
    expect(placeAcross(LAID, 0, false)).toBeUndefined();
  });

  it('crosses to the row beside and never to another line', () => {
    expect(placeBeside(LAID, 1, true)).toBe(2);
    expect(placeBeside(LAID, 2, false)).toBe(1);
    expect(placeBeside(LAID, 2, true)).toBeUndefined();
    expect(placeBeside(LAID, 5, true)).toBeUndefined();
    expect(placeBeside(LAID, 7, true)).toBeUndefined();
  });

  it('goes in order in one column, and where nothing has been laid out', () => {
    const column = [0, 42, 84].map((top) => stopAt(0, top));
    const unlaid = [0, 0, 0].map(() => stopAt(0, 0, 0, 0));
    [column, unlaid].forEach((stops) => {
      expect(placeAcross(stops, 0, true)).toBe(1);
      expect(placeAcross(stops, 2, false)).toBe(1);
      expect(placeBeside(stops, 0, true)).toBeUndefined();
    });
  });
});
