/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A title and its artist joined by one plain dash (Ivan, 2026-12-11), and
 * the names kept with the long one read as if they had been.
 */

import {
  asRecordName,
  recordName,
  recordNameParts,
} from '../../../common/recordName';
import { chatStartsWithPin } from '../../../common/soundChat/soundPins';
import pinsOfMessage from '../../../common/soundChat/soundPinsRead';

const LONG = String.fromCharCode(0x2014);

describe("a record's name", () => {
  it('is its title and its artist, or its title alone', () => {
    expect(recordName('Ultimate', 'Earth Wind And Fire')).toBe(
      'Ultimate - Earth Wind And Fire',
    );
    expect(recordName('Ultimate', '')).toBe('Ultimate');
    expect(recordName('Ultimate', undefined)).toBe('Ultimate');
  });

  it('comes apart at its last dash, whichever it was written with', () => {
    expect(recordNameParts('Peg - Live - Steely Dan')).toEqual({
      title: 'Peg - Live',
      artist: 'Steely Dan',
    });
    expect(recordNameParts(`Aja ${LONG} Steely Dan`)).toEqual({
      title: 'Aja',
      artist: 'Steely Dan',
    });
    expect(recordNameParts('Aja')).toEqual({ title: 'Aja', artist: '' });
  });

  it('is read the same from before: a pin, and the chat about it', () => {
    expect(asRecordName(`Aja ${LONG} Steely Dan`)).toBe('Aja - Steely Dan');
    const kept = `@album "Aja ${LONG} Steely Dan" id:x61\n\ntune it`;
    expect(pinsOfMessage(kept)).toEqual([
      { kind: 'album', name: 'Aja - Steely Dan', id: 'x61' },
    ]);
    expect(
      chatStartsWithPin(kept, { kind: 'album', name: 'Aja - Steely Dan' }),
    ).toBe(true);
    expect(
      chatStartsWithPin(kept, { kind: 'album', name: 'Gaucho - Steely Dan' }),
    ).toBe(false);
  });
});
