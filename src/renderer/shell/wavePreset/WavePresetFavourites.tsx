/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { presetGlyph } from '../../components/useVoicingPick';
import { findRecordPreset } from '../../dsp/recordPresets';
import VoicingIcon from '../../icons/VoicingIcon';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import runsOnMac from '../../utils/platform';
import { SONG_SOUND_ROW, type TPresetBrowse } from './usePresetBrowse';
import WavePresetPeople from './WavePresetPeople';
import WavePresetPick from './WavePresetPick';
import WavePresetRow from './WavePresetRow';
import { fillSlot } from './WavePresetText';

/**
 * Up to this many rows the reserved box has room for the tip under them;
 * past it the tip would only push the last favourite out of sight.
 */
const TIP_UNTIL_ROWS = 6;

/**
 * What the panel holds before anything is typed: None to clear the preset in
 * one press, what plays when it is no favourite, what was used last, then
 * the listener's starred
 * presets ("only the favs, nothing more") in the Preset tab's order, and
 * while there are few of them a word on how to add more.
 *
 * Never in a game's panel: a game's sound is tuned in the Gaming Lab alone.
 */
const WavePresetFavourites = ({ browse }: { browse: TPresetBrowse }) => {
  const { t } = useTranslation();
  const {
    songBack,
    lastUsed,
    shownFavourites,
    playingElsewhere,
    activeId,
    edits,
  } = browse;
  const leadRows = playingElsewhere ? 2 : 1;
  const usedFrom = leadRows + (songBack ? 1 : 0);
  const favouritesFrom = usedFrom + lastUsed.length;
  /** What a record's own preset or sound is, at its row's end. */
  const kindOf = (kind: string) =>
    t(kind === 'album' ? 'autoEq.state.album' : 'autoEq.state.song');
  const showsTip =
    edits.note === undefined &&
    favouritesFrom + shownFavourites.length <= TIP_UNTIL_ROWS;
  const key = t(runsOnMac() ? 'wavePreset.key.starMac' : 'wavePreset.key.star');

  return (
    <>
      <div className="wave-preset-menu__lead">
        <WavePresetRow
          id={browse.rowId(0)}
          glyph={
            <VoicingIcon profileId="none" className="wave-preset-menu__glyph" />
          }
          name={t('voicing.none')}
          hint={t('wavePreset.noneHint')}
          checked={activeId === 'none'}
          disabled={browse.isDisabled}
          isActive={browse.activeIndex === 0}
          onFocus={() => browse.setActiveIndex(0)}
          onPress={() => browse.play('none')}
        />
        {playingElsewhere && (
          <WavePresetPick
            browse={browse}
            preset={playingElsewhere}
            index={1}
            hint={t('wavePreset.playingNow')}
          />
        )}
      </div>
      {favouritesFrom > leadRows && (
        <span className="wave-preset-menu__group">
          {t('wavePreset.lastUsed')}
        </span>
      )}
      {songBack && (
        <WavePresetRow
          id={browse.rowId(leadRows)}
          glyph={
            <MenuIcon
              name={songBack.back.owner === 'album' ? 'album' : 'song'}
              className="wave-preset-menu__glyph"
            />
          }
          name={songBack.back.name}
          hint={kindOf(songBack.back.owner)}
          checked={false}
          disabled={browse.isDisabled}
          isActive={browse.activeIndex === leadRows}
          onFocus={() => browse.setActiveIndex(leadRows)}
          onPress={() => browse.play(SONG_SOUND_ROW)}
        />
      )}
      {lastUsed.map((preset, place) => {
        const index = usedFrom + place;
        // A record's own takes no star: it is in no list to be starred in.
        const own = findRecordPreset(preset.id);
        return own ? (
          <WavePresetRow
            key={`used-${preset.id}`}
            id={browse.rowId(index)}
            glyph={presetGlyph(preset, 'wave-preset-menu__glyph')}
            name={preset.name}
            hint={kindOf(own.record.kind)}
            checked={false}
            disabled={browse.isDisabled}
            isActive={browse.activeIndex === index}
            onFocus={() => browse.setActiveIndex(index)}
            onPress={() => browse.play(preset.id)}
          />
        ) : (
          <WavePresetPick
            key={`used-${preset.id}`}
            browse={browse}
            preset={preset}
            index={index}
          />
        );
      })}
      <span className="wave-preset-menu__group">
        {t('dsp.favorites.title')}
        <span className="wave-preset-menu__count">{browse.starred.size}</span>
      </span>
      {shownFavourites.map((preset, place) => (
        <WavePresetPick
          key={preset.id}
          browse={browse}
          preset={preset}
          index={favouritesFrom + place}
          isGone={edits.gone.has(preset.id)}
        />
      ))}
      {showsTip && (
        <p className="wave-preset-menu__tip">
          <MenuIcon name="star" className="wave-preset-menu__tip-star" />
          <span>
            {fillSlot(
              t('wavePreset.tip', { count: browse.searchableCount }),
              'key',
              <kbd className="wave-preset-menu__key">{key}</kbd>,
            )}
          </span>
        </p>
      )}
      <WavePresetPeople browse={browse} />
    </>
  );
};

export default WavePresetFavourites;
