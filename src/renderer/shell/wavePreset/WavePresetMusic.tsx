/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import {
  dspPresetRowHint,
  dspPresetStages,
  presetLayerNameOf,
} from '../../dsp/dspPresetCatalog';
import PresetCardCurve from '../../eq/presetCard/PresetCardCurve';
import usePresetCurveDesign from '../../eq/presetCard/usePresetCurveDesign';
import DspBarIcon from '../../dsp/DspBarIcon';
import { DeviceHand } from '../../device/deviceStage';
import Chevron from '../../icons/Chevron';
import VoicingIcon from '../../icons/VoicingIcon';
import { useTranslation } from '../../utils/I18nContext';
import {
  isOwnPreset,
  presetGlyph,
  usePlayingPreset,
  PEOPLE_GROUP,
} from '../../components/useVoicingPick';
import runsOnMac from '../../utils/platform';
import presetMenuKeyDown from './presetMenuKeys';
import usePresetBrowse from './usePresetBrowse';
import useWaveMenu from './useWaveMenu';
import WavePresetBrowse from './WavePresetBrowse';
import WavePresetPanel from './WavePresetPanel';

/**
 * The plate while the music's sound plays: the preset's glyph and name over
 * the wave with the mockup's chevron, and on a press the panel — what plays,
 * None, the favourites and the Preset tab (Ivan, 2026-11-20), with a field
 * that searches every preset and a star on every row (2026-11-25).
 *
 * The preset is read as the Preset tab reads it (`usePlayingPreset`), so a
 * pick, a song's or album's sound, Auto EQ or a preset made on the EQ page
 * renames the plate in the render that changes what plays.
 */
const WavePresetMusic = () => {
  const { t } = useTranslation();
  const playing = usePlayingPreset();
  const { active, activeId, isApo, original } = playing;
  const menu = useWaveMenu();
  const browse = usePresetBrowse(menu.isOpen, menu.close, playing);
  // The curve drawn as the Preset tab's cards draw it, with the EQ's own
  // model, Q and Treble design (`presetCardDrawing.ts`).
  const curveDesign = usePresetCurveDesign();
  // Where the panel hangs from (`.wave-preset__anchor`): state, so the panel
  // places itself once the element is there.
  const [anchor, setAnchor] = useState<HTMLSpanElement | null>(null);
  const isNone = activeId === 'none';
  // A rack changed since its preset went on is still that preset, by its
  // name and glyph, said to be modified, with the way back beside it.
  const shown = active ?? original;
  const isOwn = isOwnPreset(shown);
  // A Preset layer no list holds is named as the layers' chip names it: a
  // game's curve by its own name, a preset being made by the name it is
  // getting, a saved chain deleted while its layer plays as Custom.
  const name = isNone
    ? t('wavePreset.none')
    : (shown?.name ?? presetLayerNameOf(activeId, t));
  const modified = original && (
    <span className="wave-preset__modified">{t('wavePreset.modified')}</span>
  );
  const glyphOf = (className: string) =>
    shown ? (
      presetGlyph(shown, className)
    ) : (
      <VoicingIcon
        profileId={isNone ? 'none' : undefined}
        className={className}
      />
    );
  let line: string | undefined;
  if (isNone) {
    line = t('voicing.none.hint');
  } else if (isApo) {
    // Equalizer APO plays a preset's curve and none of its rack.
    line = t('dsp.quick.apo');
  } else if (original) {
    line = t('wavePreset.modifiedLine');
  } else if (isOwn) {
    line = t('wavePreset.yours');
  } else if (active?.group === PEOPLE_GROUP) {
    // A shared preset on trial (`usePeopleTrial`): it says it is one.
    line = t('presetCommunity.trying');
  } else if (active?.group === 'genre') {
    // A genre's own line, from its notes; any other preset's would be the
    // list of its stages, which the chips under it already are.
    line = dspPresetRowHint(active, t);
  }
  // A modified rack's stages are the ones it runs now, not its preset's.
  const stages =
    shown && !isApo
      ? dspPresetStages({ ...shown, settings: playing.settings }, t)
      : [];

  // A theme's plate and this one both cut a long name: the whole of it is what
  // the pointer reads.
  const said = original ? `${name} ${t('wavePreset.modified')}` : name;

  return (
    <DeviceHand
      id="preset.menu"
      control={{ value: menu.isOpen, text: { text: said } }}
    >
      <div className="wave-preset__holder" ref={menu.holderRef}>
        <button
          ref={menu.plateRef}
          type="button"
          className={`wave-preset__plate${isNone ? ' is-none' : ''}${
            isOwn ? ' is-own' : ''
          }`}
          title={isNone ? undefined : said}
          aria-haspopup="menu"
          aria-expanded={menu.isOpen}
          aria-label={
            isNone
              ? t('wavePreset.noneLabel')
              : t(original ? 'wavePreset.modifiedLabel' : 'wavePreset.label', {
                  name,
                })
          }
          onClick={menu.toggle}
        >
          {glyphOf('wave-preset__glyph')}
          {/* One box on the name's baseline: centred apart, the smaller word
            sat on a line of its own, higher than the name's. */}
          <span className="wave-preset__title">
            <span className="wave-preset__name">{name}</span>
            {modified}
          </span>
          <Chevron className="wave-preset__caret" />
        </button>
        <span ref={setAnchor} className="wave-preset__anchor" aria-hidden />

        <WavePresetPanel
          anchor={anchor}
          isOpen={menu.isOpen}
          arrive={menu.arrive}
          close={menu.close}
          onKeyDown={presetMenuKeyDown(browse, runsOnMac())}
          header={
            <>
              <div
                className={`wave-preset-head${original ? ' is-modified' : ''}`}
              >
                {glyphOf('wave-preset-head__glyph')}
                <strong className="wave-preset-head__name">
                  {name}
                  {modified}
                </strong>
                {line && <span className="wave-preset-head__line">{line}</span>}
                {/* At the row's end, where the eye leaves the name: the preset
                  put back as it was, rack and curve, as a pick puts it on. */}
                {original && (
                  <button
                    type="button"
                    className="button small subtle wave-preset-head__reset"
                    title={t('wavePreset.resetHint', { name })}
                    aria-label={t('wavePreset.resetHint', { name })}
                    disabled={browse.isDisabled}
                    onClick={() => browse.play(original.id)}
                  >
                    <DspBarIcon name="revert" />
                    {t('wavePreset.reset')}
                  </button>
                )}
              </div>
              {shown?.curve && (
                <div className="wave-preset-head__curve">
                  <PresetCardCurve
                    curve={shown.curve}
                    design={curveDesign}
                    tone={isOwn ? 'own' : 'playing'}
                  />
                </div>
              )}
              {stages.length > 0 && (
                <div
                  className="eq-preset-tab__stages wave-preset-head__stages"
                  role="group"
                  aria-label={t('eq.preset.rack')}
                >
                  <ul>
                    {stages.map((stage) => (
                      <li key={stage}>{stage}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          }
        >
          <WavePresetBrowse browse={browse} />
        </WavePresetPanel>
      </div>
    </DeviceHand>
  );
};

export default WavePresetMusic;
