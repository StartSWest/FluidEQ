/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { parseSubmissionRow } from '../../../common/plusReview';

const SHA = 'ab'.repeat(32);

/** A row of `my_scene_submissions` as PostgREST sends it. */
const submission = (over: Record<string, unknown> = {}) => ({
  scene_id: 'neon-city',
  version: 3,
  category: 'cities',
  category2: null,
  names: { en: 'Neon City' },
  swatch: ['#050a1a', '#00e5cf'],
  state: 'pending',
  reason: null,
  reason_note: null,
  submitted_at: '2026-09-18T10:00:00.000Z',
  decided_at: null,
  live_version: 2,
  first_version: 1,
  ...over,
});

/** A row of `admin_scene_submissions` as PostgREST sends it. */
describe('what a maker sent for review', () => {
  it('reads a scene that waits, with the version members have now', () => {
    expect(parseSubmissionRow(submission())).toEqual({
      sceneId: 'neon-city',
      version: 3,
      category: 'cities',
      names: { en: 'Neon City' },
      swatch: ['#050a1a', '#00e5cf'],
      state: 'pending',
      submittedAt: '2026-09-18T10:00:00.000Z',
      liveVersion: 2,
      firstVersion: 1,
    });
  });

  it('says which are for the desktop, FluidWallpapers’ own', () => {
    expect(parseSubmissionRow(submission({ kind: 'wallpaper' }))).toMatchObject(
      { wallpaper: true },
    );
    ['fluideq', null, undefined].forEach((kind) => {
      expect(parseSubmissionRow(submission({ kind }))).not.toHaveProperty(
        'wallpaper',
      );
    });
  });

  // Server 0165: one of FluidEQ's own, waiting, listed to its publishers.
  // Its files are filed under the reserved creator and it is withdrawn by
  // its look, so a row that lost the flag was read and withdrawn as the
  // publisher's own scene: no picture, and a withdrawal that removed nothing.
  it('keeps whether the scene is one of FluidEQ’s own, and only on true', () => {
    expect(parseSubmissionRow(submission({ official: true }))).toMatchObject({
      official: true,
    });
    [false, null, 'true', 1, undefined].forEach((official) => {
      expect(parseSubmissionRow(submission({ official }))).not.toHaveProperty(
        'official',
      );
    });
  });

  it('reads the admin’s line in every language it was written in', () => {
    const notes = {
      en: 'The white flash at the drop covers a quarter of the view.',
      de: 'Der weiße Blitz beim Drop bedeckt ein Viertel des Bildes.',
    };
    expect(
      parseSubmissionRow(
        submission({
          state: 'rejected',
          reason: 'flashing',
          reason_note: 'The white flash at the drop.',
          reason_notes: notes,
          decided_at: '2026-09-19T08:00:00.000Z',
        }),
      ),
    ).toMatchObject({ reasonNotes: notes });
  });

  it('falls back to the single line when the lines cannot be read', () => {
    expect(
      parseSubmissionRow(
        submission({
          state: 'rejected',
          reason: 'flashing',
          reason_note: 'The white flash at the drop.',
          reason_notes: { en: 'x'.repeat(1001) },
          decided_at: '2026-09-19T08:00:00.000Z',
        }),
      ),
    ).toMatchObject({ reasonNotes: { en: 'The white flash at the drop.' } });
  });

  it('reads a refusal with its reason and the admin’s line', () => {
    expect(
      parseSubmissionRow(
        submission({
          state: 'rejected',
          reason: 'flashing',
          reason_note: '  The white flash\tat the drop  ',
          decided_at: '2026-09-19T08:00:00.000Z',
        }),
      ),
    ).toMatchObject({
      state: 'rejected',
      reason: 'flashing',
      reasonNotes: { en: 'The white flash at the drop' },
      decidedAt: '2026-09-19T08:00:00.000Z',
    });
  });

  it('names the folder its files wait in, when the server says, and nothing else', () => {
    expect(
      parseSubmissionRow(submission({ payload_sha256: SHA })),
    ).toMatchObject({ sha256: SHA });
    // A server from before migration 0038, or a value that is not a hash.
    [undefined, 'not-a-hash', SHA.toUpperCase()].forEach((payload) => {
      expect(
        parseSubmissionRow(submission({ payload_sha256: payload })),
      ).not.toHaveProperty('sha256');
    });
  });

  it('keeps a reason and a line only on a refusal', () => {
    const approved = parseSubmissionRow(
      submission({
        state: 'approved',
        reason: 'flashing',
        reason_note: 'left over',
        decided_at: '2026-09-19T08:00:00.000Z',
      }),
    );
    expect(approved).not.toHaveProperty('reason');
    expect(approved).not.toHaveProperty('reasonNotes');
  });

  // The server's approval with a suggestion to the maker: the scene is in the
  // gallery, and the reviewer's line is advice for its next version.
  describe('the reviewer’s suggestion with an approval', () => {
    const SUGGESTION = {
      en: 'Lovely scene. The drop could hit harder with a brighter flash.',
      ja: '素敵なシーンです。ドロップでもう少し明るく光らせると映えます。',
    };
    const approved = (over: Record<string, unknown> = {}) =>
      submission({
        state: 'approved',
        decided_at: '2026-12-19T08:00:00.000Z',
        ...over,
      });

    it('reads it in every language it was written in', () => {
      expect(
        parseSubmissionRow(approved({ approval_notes: SUGGESTION })),
      ).toMatchObject({ state: 'approved', approvalNotes: SUGGESTION });
    });

    it('reads an approval with none, from this server or one before it, as no suggestion', () => {
      // Control: the same row with a suggestion does carry one.
      expect(
        parseSubmissionRow(approved({ approval_notes: SUGGESTION })),
      ).toHaveProperty('approvalNotes');
      [{ approval_notes: null }, {}].forEach((over) => {
        const row = parseSubmissionRow(approved(over));
        expect(row).toMatchObject({ state: 'approved', sceneId: 'neon-city' });
        expect(row).not.toHaveProperty('approvalNotes');
      });
    });

    it.each([
      ['a line too long to keep', { en: 'x'.repeat(1001) }],
      ['a key that names no language', { en: 'Fine.', xx: 'Fine.' }],
      ['a line that is not text', { en: 42 }],
      ['no English to fall back to', { de: 'Schön.' }],
      ['a single string', 'Brighter flash at the drop.'],
      ['a list', ['Brighter flash at the drop.']],
    ])('keeps the approval and drops %s', (_label, notes) => {
      const row = parseSubmissionRow(approved({ approval_notes: notes }));
      expect(row).toMatchObject({ state: 'approved', version: 3 });
      expect(row).not.toHaveProperty('approvalNotes');
    });

    it('keeps a suggestion only on an approval', () => {
      // Control: the approved row keeps it.
      expect(
        parseSubmissionRow(approved({ approval_notes: SUGGESTION })),
      ).toHaveProperty('approvalNotes', SUGGESTION);
      [
        { state: 'pending', decided_at: null },
        { state: 'rejected', reason: 'flashing' },
      ].forEach((over) => {
        const row = parseSubmissionRow(
          approved({ ...over, approval_notes: SUGGESTION }),
        );
        expect(row).toMatchObject({ state: over.state });
        expect(row).not.toHaveProperty('approvalNotes');
      });
    });
  });

  it.each([
    ['a refusal without its reason', { state: 'rejected', reason: null }],
    ['a reason the server never gives', { state: 'rejected', reason: 'ugly' }],
    ['a state it does not know', { state: 'maybe' }],
    ['a scene id that is a path', { scene_id: '../../etc' }],
    ['no category', { category: '' }],
    ['a version that is not a count', { version: 'three' }],
    ['no names', { names: null }],
  ])('refuses %s', (_label, over) => {
    expect(parseSubmissionRow(submission(over))).toBeUndefined();
  });

  it('files a category newer than this app under abstract, or the list it is in fails whole', () => {
    expect(parseSubmissionRow(submission({ category: 'newer' }))).toMatchObject(
      { category: 'abstract' },
    );
    expect(
      parseSubmissionRow(
        submission({ category: 'abstract', categories: ['spectrums'] }),
      ),
    ).toMatchObject({ category: 'spectrums' });
  });
});
