/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { endsOn, hourOf } from 'renderer/dress/weekClock';

/**
 * The day the week's window goes. "Today" was said for the whole of the last
 * twenty-four hours, though it went the day after.
 */

const at = (day: number, hour: number) =>
  new Date(2026, 11, day, hour, 40).getTime();
const iso = (day: number, hour: number) =>
  new Date(at(day, hour)).toISOString();

it('is today only on the day itself', () => {
  expect(endsOn(iso(27, 18), at(27, 9))).toBe('today');
  // Twenty-three hours of it left, and still tomorrow.
  expect(endsOn(iso(27, 18), at(26, 19))).toBe('tomorrow');
  expect(endsOn(iso(27, 18), at(25, 19))).toBe('later');
});

it('says the hour as the language writes one', () => {
  expect(hourOf(iso(27, 18), 'es')).toBe('18:40');
  expect(hourOf(iso(27, 18), 'en')).toMatch(/^6:40\sPM$/);
});
