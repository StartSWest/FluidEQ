/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a video and a Karaoke song do when the window is put away
 * (`common/outOfSight.ts`): the choices as they are kept, the question as a
 * window sends it, and the names the card's own page says them by.
 */

import fs from 'fs';
import path from 'path';
import {
  OUT_OF_SIGHT_WORDS,
  isOutOfSightAnswer,
  OUT_OF_SIGHT_CARD_CHANNEL,
  OUT_OF_SIGHT_CARD_DRAWN_CHANNEL,
  OUT_OF_SIGHT_DEFAULT,
  parseOutOfSight,
  parseOutOfSightCard,
} from '../../../common/outOfSight';

const ASSETS = path.join(__dirname, '..', '..', '..', '..', 'assets');

const CARD = {
  player: 'video',
  what: 'Online Media · FluidEQ is out of sight',
  title: 'The video keeps playing',
  detail: 'The window stays in memory: {mb} MB.',
  keep: 'Keep playing',
  free: 'Stop and free {mb} MB',
  always: 'Don’t ask me again',
  foot: 'Change it any time in the menu.',
  close: 'Close',
};

describe('the choices, as they are kept', () => {
  it('asks, until something else was chosen', () => {
    expect(OUT_OF_SIGHT_DEFAULT).toEqual({ video: 'ask', karaoke: 'ask' });
    expect(parseOutOfSight(undefined)).toEqual(OUT_OF_SIGHT_DEFAULT);
    // What a store that kept the word `null` hands back: an object to
    // JavaScript, with nothing in it to read.
    expect(parseOutOfSight(null)).toEqual(OUT_OF_SIGHT_DEFAULT);
    expect(parseOutOfSight('free')).toEqual(OUT_OF_SIGHT_DEFAULT);
    expect(parseOutOfSight(['free', 'free'])).toEqual(OUT_OF_SIGHT_DEFAULT);
  });

  it('keeps each player’s own choice, and asks again for one it cannot read', () => {
    expect(parseOutOfSight({ video: 'free', karaoke: 'keep' })).toEqual({
      video: 'free',
      karaoke: 'keep',
    });
    // A word it does not know stops nothing: that player is asked about.
    expect(parseOutOfSight({ video: 'stop', karaoke: 'keep' })).toEqual({
      video: 'ask',
      karaoke: 'keep',
    });
    expect(parseOutOfSight({ karaoke: 'free', library: 'free' })).toEqual({
      video: 'ask',
      karaoke: 'free',
    });
  });

  it('takes only the two answers for an answer', () => {
    expect(['keep', 'free'].every(isOutOfSightAnswer)).toBe(true);
    expect(['ask', '', undefined, true].some(isOutOfSightAnswer)).toBe(false);
  });
});

describe('the question, as a window sends it', () => {
  it('is taken whole, and with nothing it did not ask to carry', () => {
    expect(parseOutOfSightCard({ ...CARD, script: 'x' })).toEqual(CARD);
  });

  it('is nothing with a sentence missing, empty, too long or not words', () => {
    // Control: the same card, whole, is one.
    expect(parseOutOfSightCard(CARD)).toBeDefined();
    expect(parseOutOfSightCard({ ...CARD, foot: undefined })).toBeUndefined();
    expect(parseOutOfSightCard({ ...CARD, title: '' })).toBeUndefined();
    expect(
      parseOutOfSightCard({ ...CARD, detail: 'x'.repeat(401) }),
    ).toBeUndefined();
    expect(parseOutOfSightCard({ ...CARD, keep: 7 })).toBeUndefined();
  });

  it('is nothing for a player that is not one of the two, or for no card at all', () => {
    expect(parseOutOfSightCard({ ...CARD, player: 'library' })).toBeUndefined();
    expect(parseOutOfSightCard(undefined)).toBeUndefined();
    expect(parseOutOfSightCard(null)).toBeUndefined();
    expect(parseOutOfSightCard([CARD])).toBeUndefined();
  });
});

describe('the card’s own page', () => {
  const page = fs.readFileSync(path.join(ASSETS, 'away-card.html'), 'utf8');
  const preload = fs.readFileSync(
    path.join(ASSETS, 'away-card-preload.js'),
    'utf8',
  );

  it('says its two messages by the names main hears them by', () => {
    // The preload is plain script and cannot bring these in: written twice,
    // and kept the same here.
    expect(preload).toContain(`'${OUT_OF_SIGHT_CARD_CHANNEL}'`);
    expect(preload).toContain(`'${OUT_OF_SIGHT_CARD_DRAWN_CHANNEL}'`);
    expect(preload.match(/ipcRenderer\.send\(/g)).toHaveLength(2);
  });

  it('runs no script of its own and admits none', () => {
    expect(page).not.toMatch(/<script/i);
    expect(page).toContain(
      `content="default-src 'none'; style-src 'unsafe-inline'"`,
    );
  });

  it('has a place for every sentence and both keys, by the names its preload fills', () => {
    OUT_OF_SIGHT_WORDS.forEach((name) => {
      expect(page).toContain(`id="${name}"`);
      expect(preload).toContain(`'${name}'`);
    });
  });

  it('is flat on the desktop: no shadow under it', () => {
    const shadows = page.match(/box-shadow:[^;]+;/g) ?? [];
    expect(shadows.length).toBeGreaterThan(0);
    expect(shadows.every((shadow) => shadow.includes('inset'))).toBe(true);
  });
});
