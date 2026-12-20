/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What the account published and sent, read once for the gallery's Your
 * scenes and the Account panel (`plus/myScenes.ts`).
 */
import type { IPublishedScene } from 'common/plusGallery';
import type { ISceneSubmission } from 'common/plusReview';
import { premiumLookId } from 'common/scenePacks';
import { publicationId, sentOnly, submissionId } from 'renderer/plus/myScenes';

const published = (sceneId: string, official = false): IPublishedScene =>
  ({ sceneId, official }) as IPublishedScene;
const sent = (
  sceneId: string,
  state: ISceneSubmission['state'],
): ISceneSubmission => ({ sceneId, state }) as ISceneSubmission;

describe('what was sent and is not in the gallery', () => {
  it('keeps waiting and refused scenes, never one already published or approved', () => {
    expect(
      sentOnly(
        [published('lava')],
        [
          sent('lava', 'pending'),
          sent('nova', 'pending'),
          sent('reef', 'rejected'),
          sent('tide', 'approved'),
        ],
      ).map((entry) => entry.sceneId),
    ).toEqual(['nova', 'reef']);
  });

  it('does not let one of FluidEQ’s own hide a member scene of the same id', () => {
    expect(
      sentOnly([published('lava', true)], [sent('lava', 'pending')]).map(
        (entry) => entry.sceneId,
      ),
    ).toEqual(['lava']);
  });

  // Server 0165: FluidEQ's own wait for review too. A waiting update of one
  // already in the gallery belongs on its published row; listed alone, its
  // Withdraw took the published scene down with it.
  it('keeps a waiting update of FluidEQ’s own on its published row', () => {
    expect(
      sentOnly(
        [published('ember', true)],
        [
          { ...sent('ember', 'pending'), official: true },
          { ...sent('ember', 'rejected'), official: true },
          { ...sent('dune', 'pending'), official: true },
        ],
      ).map((entry) => submissionId(entry)),
    ).toEqual([premiumLookId('dune')]);
  });

  it('does not let a member scene hide one of FluidEQ’s own of the same id', () => {
    expect(
      sentOnly(
        [published('lava')],
        [{ ...sent('lava', 'pending'), official: true }],
      ).map((entry) => submissionId(entry)),
    ).toEqual([premiumLookId('lava')]);
  });

  it('withdraws FluidEQ’s own by its look and a member’s by its id', () => {
    expect(submissionId({ ...sent('ember', 'pending'), official: true })).toBe(
      premiumLookId('ember'),
    );
    expect(submissionId(sent('lava', 'pending'))).toBe('lava');
  });

  it('takes FluidEQ’s own down by its look and a member’s by its id', () => {
    expect(publicationId(published('ember', true))).toBe(
      premiumLookId('ember'),
    );
    expect(publicationId(published('lava'))).toBe('lava');
  });
});
