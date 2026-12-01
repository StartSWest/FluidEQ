/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IPortableDspChain } from '../../../../common/dsp/dspChainPresetFile';
import type { IPresetForumPost } from '../../../../common/userPresetsFile';
import {
  applyDspSettings,
  persistDspSettings,
  useDspSettings,
} from '../../../dsp/store';
import { useDspPresetSelection } from '../../../dsp/useDspPresetSelection';
import {
  addUserDspPreset,
  type IUserDspPreset,
} from '../../../dsp/userDspPresets';

/** Where a shared preset came from, kept with it once it is the listener's. */
export interface ISharedPresetOrigin {
  /** The short link it came by. */
  sharedId?: string;
  /** The forum post it came from: where its likes and reviews are read. */
  forumPost?: IPresetForumPost;
}

/**
 * A shared preset taken in: kept in Yours and put on, the one press a post's
 * card, the import, a link's question and Community each offer.
 *
 * Added, never saved over: a name one of the listener's presets already has
 * is numbered ("Night Drive (2)"), because a stranger's preset that replaced
 * one of the listener's own by sharing its name would be a preset lost to a
 * paste. The DSP page's own Import keeps its rule of replacing.
 */
const useAddSharedPreset = () => {
  const settings = useDspSettings();
  const { apply } = useDspPresetSelection(
    settings,
    applyDspSettings,
    persistDspSettings,
    true,
  );
  return async (
    preset: IPortableDspChain,
    origin?: ISharedPresetOrigin,
  ): Promise<IUserDspPreset> => {
    // It keeps where it came from, so its notes can show its post's likes
    // and reviews, and never offer to post somebody else's preset as theirs.
    const saved = await addUserDspPreset(
      preset.name,
      preset.settings,
      preset.curve,
      undefined,
      origin,
    );
    await apply(saved.id);
    return saved;
  };
};

export default useAddSharedPreset;
