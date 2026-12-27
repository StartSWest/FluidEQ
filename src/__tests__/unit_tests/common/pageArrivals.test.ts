/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a page says its arriving was made of, as main reads it
 * (`common/windowMode.ts`, `pageArrivalsOf`): written in the log as it is,
 * so only what is a part with its time is taken from it.
 */

import { pageArrivalsOf } from '../../../common/windowMode';

it('reads the parts a page names, in the order it names them', () => {
  expect(
    pageArrivalsOf([
      ['letters', 410],
      ['state', 702],
      ['whole', 815],
    ]),
  ).toEqual([
    ['letters', 410],
    ['state', 702],
    ['whole', 815],
  ]);
});

it('reads nothing from what is no list', () => {
  expect(pageArrivalsOf(undefined)).toEqual([]);
  expect(pageArrivalsOf('whole 815')).toEqual([]);
  expect(pageArrivalsOf({ whole: 815 })).toEqual([]);
});

it('leaves out whatever in the list is no part with its time', () => {
  expect(
    pageArrivalsOf([
      ['letters', 410],
      ['state', '702'],
      [7, 702],
      ['scene'],
      ['page', 300, 'more'],
      ['looks', Number.NaN],
      ['tour', Number.POSITIVE_INFINITY],
      'whole',
      null,
      ['whole', 815],
    ]),
  ).toEqual([
    ['letters', 410],
    ['whole', 815],
  ]);
});

it('reads no more parts than a page has kinds of them', () => {
  const many = Array.from({ length: 500 }, (_, index) => ['picture', index]);
  const read = pageArrivalsOf(many);
  expect(read).toHaveLength(32);
  expect(read[31]).toEqual(['picture', 31]);
});
