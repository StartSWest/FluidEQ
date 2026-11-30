/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import VoicingIcon from '../../icons/VoicingIcon';
import { useTranslation } from '../../utils/I18nContext';
import type { TPresetBrowse } from './usePresetBrowse';
import WavePresetRow from './WavePresetRow';
import { markedText } from './WavePresetText';

/**
 * Featured and Community in the plate's panel, under the favourites or
 * after what a search found: the same two headings as the Preset tab's rail,
 * each with its first few presets. A press tries one in the Preset tab,
 * which opens on it; the rest of each list is there.
 *
 * No star: a shared preset becomes the listener's with Add, in its notes.
 */
const WavePresetPeople = ({ browse }: { browse: TPresetBrowse }) => {
  const { t } = useTranslation();
  const terms = browse.query.trim() === '' ? undefined : [browse.query.trim()];
  let index = browse.peopleFrom;
  return (
    <>
      {browse.peopleSections.map(({ group, presets }) => (
        <div key={group} className="wave-preset-menu__section">
          <span className="wave-preset-menu__group">
            {group === 'featured'
              ? t('presetCommunity.featured')
              : t('presetCommunity.community')}
          </span>
          {presets.map((preset) => {
            const place = index;
            index += 1;
            return (
              <div key={preset.id} className="wave-preset-menu__entry">
                <WavePresetRow
                  id={browse.rowId(place)}
                  glyph={
                    <VoicingIcon
                      profileId="ownCurve"
                      className="wave-preset-menu__glyph is-people"
                    />
                  }
                  name={preset.name}
                  shownName={markedText(preset.name, terms)}
                  hint={
                    preset.featured
                      ? t('presetCommunity.pick')
                      : (preset.author ?? t('presetCommunity.member'))
                  }
                  checked={preset.id === browse.activeId}
                  disabled={browse.isDisabled}
                  isActive={place === browse.activeIndex}
                  onFocus={() => browse.setActiveIndex(place)}
                  onPress={() => browse.play(preset.id)}
                />
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
};

export default WavePresetPeople;
