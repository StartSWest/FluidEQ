/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The thread a theme's own code runs in (`device/designLoop.ts`), run here as
 * the text it is. What is under the hand is read against a drawing: a design
 * just begun has made none, and is asked all the same when the pointer is
 * already over it, at its page's opening and as the window comes back from
 * being put away.
 */

import vm from 'vm';
import designScript from '../../../renderer/device/designLoop';

/**
 * A piece whose picture is worked by hand, written as a theme writes one: its
 * `at` and `to` read the state its last drawing was made from.
 */
const CODE = `
var FluidDevice = {
  plan: function () {
    return {
      W: 400,
      H: 200,
      hands: {
        curve: {
          kind: 'drag', x: 0, y: 0, w: 400, h: 200,
          at: function (s, x) { return s.bands[0] + x; },
          to: function (s, part, x, y) { return s.bands[0] + y; },
        },
      },
    };
  },
  from: function (app) { return { bands: [app.v.first] }; },
  still: function () { return '<rect/>'; },
  live: function () { return '<circle/>'; },
};
`;

interface ISaid {
  kind: string;
  id?: number;
  value?: unknown;
  message?: string;
}

const STATE = {
  win: 'a',
  lang: 'en',
  on: true,
  v: { first: 100 },
  x: {},
  w: {},
  was: {},
  size: {},
};

/** The design begun, and what it has said to its page. */
const begin = () => {
  const said: ISaid[] = [];
  const drawn: unknown[] = [];
  const scope: Record<string, unknown> = {
    postMessage: (message: ISaid) => said.push(message),
    onmessage: null,
  };
  scope.self = scope;
  vm.runInNewContext(designScript(CODE), scope);
  const tell = (data: unknown) =>
    (scope.onmessage as (event: { data: unknown }) => void)({ data });
  const port = {
    onmessage: (_event: { data: unknown }) => {},
    postMessage: (drawing: unknown) => drawn.push(drawing),
  };
  tell({ kind: 'player', port });
  return {
    said,
    drawn,
    tell,
    /** Its player asks it for a drawing. */
    draw: () =>
      port.onmessage({
        data: {
          state: STATE,
          frame: { t: 0, playing: false, r: {} },
          still: true,
        },
      }),
    answerTo: (id: number) =>
      said.filter((each) => each.kind === 'answer' && each.id === id),
  };
};

it('says what it needs as it begins, and where its hands are when asked', () => {
  const { said, tell, answerTo } = begin();
  expect(said[0]).toMatchObject({ kind: 'needs' });
  tell({ kind: 'plan', id: 1, state: STATE });
  expect(answerTo(1)).toEqual([
    expect.objectContaining({
      value: expect.objectContaining({ width: 400, height: 200 }),
    }),
  ]);
});

it('finds nothing under the hand before it has made a drawing, and does not fail', () => {
  const { said, tell, answerTo } = begin();
  tell({ kind: 'plan', id: 1, state: STATE });
  tell({ kind: 'at', id: 2, control: 'curve', x: 5, y: 5 });
  tell({ kind: 'to', id: 3, control: 'curve', part: 'node', x: 5, y: 7 });
  expect(answerTo(2)).toEqual([{ kind: 'answer', id: 2, value: undefined }]);
  expect(answerTo(3)).toEqual([{ kind: 'answer', id: 3, value: undefined }]);
  // Failed, its page goes back to FluidEQ's own until another look is worn.
  expect(said.filter(({ kind }) => kind === 'failed')).toEqual([]);
});

it('reads the hand against its last drawing once it has made one', () => {
  // The control of the case above: the same asks, after a drawing.
  const { said, drawn, tell, draw, answerTo } = begin();
  tell({ kind: 'plan', id: 1, state: STATE });
  draw();
  expect(drawn).toEqual([{ still: '<rect/>', live: '<circle/>' }]);
  tell({ kind: 'at', id: 2, control: 'curve', x: 5, y: 5 });
  tell({ kind: 'to', id: 3, control: 'curve', part: 'node', x: 5, y: 7 });
  expect(answerTo(2)).toEqual([{ kind: 'answer', id: 2, value: 105 }]);
  expect(answerTo(3)).toEqual([{ kind: 'answer', id: 3, value: 107 }]);
  expect(said.filter(({ kind }) => kind === 'failed')).toEqual([]);
});
