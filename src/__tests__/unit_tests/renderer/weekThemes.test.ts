/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  forgetWeekThemes,
  noteWeekTheme,
  themesOfWeek,
} from 'renderer/dress/weekThemes';

/** The themes worn in the free week, for its last days and its end to show. */

beforeEach(() => window.localStorage.clear());

it('keeps each once, in the order they were first worn', () => {
  ['jukebox', 'orrery', 'jukebox'].forEach((id) =>
    noteWeekTheme('me', 'friday', id),
  );
  expect(themesOfWeek('me')).toEqual(['jukebox', 'orrery']);
});

it('is one account’s, and one week’s', () => {
  noteWeekTheme('me', 'friday', 'jukebox');
  expect(themesOfWeek('other')).toEqual([]);
  expect(themesOfWeek(undefined)).toEqual([]);
  noteWeekTheme('me', 'monday', 'orrery');
  expect(themesOfWeek('me')).toEqual(['orrery']);
});

it('is gone once let go, and nothing where it does not read', () => {
  noteWeekTheme('me', 'friday', 'jukebox');
  forgetWeekThemes();
  expect(themesOfWeek('me')).toEqual([]);
  window.localStorage.setItem('fluideq.weekThemes', '{"account":"me"');
  expect(themesOfWeek('me')).toEqual([]);
});
