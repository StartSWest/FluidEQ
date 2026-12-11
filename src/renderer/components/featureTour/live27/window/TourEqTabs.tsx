/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { DSP_PRESETS } from '../../../../../common/dsp/presets';
import { toneTravel } from '../../../../../common/tone';
import {
  dspPresetName,
  dspPresetRowHint,
  QUICK_DSP_PRESETS,
  type IDspCatalogEntry,
} from '../../../../dsp/dspPresetCatalog';
import EqCutKnob from '../../../../eq/EqCutKnob';
import { FactoryPresetNotes } from '../../../../eq/presetCard/PresetNotes';
import PresetTile from '../../../../eq/presetCard/PresetTile';
import usePresetCurveDesign from '../../../../eq/presetCard/usePresetCurveDesign';
import ToneTiltEnds from '../../../../eq/ToneTiltEnds';
import { TONE_CONTROLS } from '../../../../eq/useTone';
import { useTranslation } from '../../../../utils/I18nContext';
import Knob from '../../../../widgets/Knob';
import '../../../../styles/EqLayers.scss';
import '../../../../styles/MainContent.scss';

const nothing = () => undefined;

/** The genres on the page, in its own order, as many as its grid shows. */
const SHOWN = 12;
const STARRED: ReadonlySet<string> = new Set(['jazz']);

/**
 * The Preset tab on Genres, as `EqPresetTab` lays it out, `playing` lit and
 * its notes beside the grid. The tiles and the notes are the tab's own; the
 * tab itself lists and plays the listener's presets.
 */
export function TourPresetTab({ playing }: { playing: string }) {
  const { t } = useTranslation();
  const design = usePresetCurveDesign();
  const genres = DSP_PRESETS.filter((preset) => preset.group === 'genre');
  const entryOf = (preset: (typeof DSP_PRESETS)[number]): IDspCatalogEntry => ({
    ...preset,
    name: dspPresetName(preset, t),
  });
  const first = genres.filter((preset) =>
    ['pop', 'rock', 'jazz', 'electronic'].includes(preset.id),
  );
  const shown = [...first, ...genres.filter((one) => !first.includes(one))]
    .slice(0, SHOWN)
    .map(entryOf);
  const noted = shown.find((preset) => preset.id === playing);
  const groups = [
    ['saved', t('dsp.eqPreset.saved'), 3],
    ['favorites', t('dsp.favorites.title'), 4],
    ['classic', t('dsp.quick.classics'), QUICK_DSP_PRESETS.length],
    ['genre', t('voicing.groupGenre'), genres.length],
  ] as const;
  return (
    <div className="eq-layer-panel--preset tour-window__preset">
      <div className="eq-preset-tab">
        <nav className="eq-preset-tab__groups">
          {groups.map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              className="eq-preset-tab__group"
              aria-pressed={id === 'genre'}
            >
              <span>{label}</span>
              <span className="eq-preset-tab__count">{count}</span>
            </button>
          ))}
        </nav>
        <div className="eq-preset-tab__list">
          <div className="eq-preset-tab__head">
            <strong>{t('voicing.groupGenre')}</strong>
            <span>{t('eq.preset.count', { count: genres.length })}</span>
          </div>
          <div className="eq-preset-tab__grid">
            {shown.map((preset) => (
              <PresetTile
                key={preset.id}
                preset={preset}
                hint={dspPresetRowHint(preset, t)}
                isPlaying={preset.id === playing}
                isDisabled={false}
                isFavourite={STARRED.has(preset.id)}
                starLabel={t('library.playlist.addToFavorites')}
                design={design}
                onToggleStar={nothing}
                onApply={nothing}
                onPoint={nothing}
                onEditCopy={nothing}
              />
            ))}
          </div>
        </div>
        <aside className="eq-preset-tab__detail">
          <div className="eq-preset-tab__detail-body">
            {noted && (
              <FactoryPresetNotes
                preset={noted}
                isDisabled={false}
                onEditCopy={nothing}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

const TONE = { bass: 2.5, mid: -1, treble: 1.5, tilt: 0 } as const;

/**
 * The Tone tab's dials, as `EqToneTab` lays them out: the real ones turn the
 * listener's own Tone.
 */
export function TourToneTab() {
  const { t } = useTranslation();
  return (
    <div className="eq-tone-tab">
      <div className="eq-flat-editor eq-flat-editor--tone">
        <EqCutKnob cut="low" />
        {TONE_CONTROLS.map(({ knob, labelKey }) => {
          const dial = (
            <Knob
              name={t(labelKey)}
              value={TONE[knob]}
              min={-toneTravel(knob)}
              max={toneTravel(knob)}
              isDisabled={false}
              step={0.1}
              unit="dB"
              defaultValue={0}
              handleChange={async () => undefined}
            />
          );
          return (
            <div
              key={knob}
              className="eq-flat-editor__control eq-flat-editor__control--centred"
            >
              <span>{t(labelKey)}</span>
              {knob === 'tilt' ? (
                <ToneTiltEnds value={TONE.tilt} isDisabled={false}>
                  {dial}
                </ToneTiltEnds>
              ) : (
                dial
              )}
            </div>
          );
        })}
        <EqCutKnob cut="high" />
      </div>
      <p className="eq-tone-tab__note">
        <span className="eq-tone-tab__swatch" aria-hidden="true" />
        {t('eq.tone.note')}
      </p>
    </div>
  );
}
