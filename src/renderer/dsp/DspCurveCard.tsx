/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useMemo, useRef, useState } from 'react';
import {
  clampEqBand,
  DSP_DEFAULTS,
  type IEqBandSettings,
  type IEqSettings,
} from '../../common/dsp/chain';
import {
  PRESET_CURVE_MAX_BANDS,
  clampPresetCurve,
} from '../../common/dsp/presetCurveClamp';
import { CURVE_MAX_INTENSITY } from '../../common/voicing';
import { useIsLiveAudioProvided } from '../audio/LiveAudioContext';
import LabelledKnob from '../components/LabelledKnob';
import { freeFrequency, newDraftBand } from '../eq/ownPresets/presetEditBands';
import useMatchedDesign from '../graph/useMatchedDesign';
import { ColorEnum } from '../styles/color';
import { useTranslation } from '../utils/I18nContext';
import useOutputRate from '../utils/useOutputRate';
import RichPick from '../widgets/RichPick';
import Switch from '../widgets/Switch';
import DspBarIcon from './DspBarIcon';
import { DspCurveBandFields, DspCurveBandList } from './DspCurveBands';
import DspCurveGenrePins from './DspCurveGenrePins';
import DspEqGraph from './DspEqGraph';
import { curveAtStrength, writtenGain } from './curveAtStrength';
import { InfoMark } from './GenreNotesParts';
import { genreNotesFor } from './genreNotesModel';
import { openGenreNotes } from './genreNotesStore';
import {
  cardLayoutProps,
  StageLayoutProvider,
  useCardLayout,
} from './stageLayout';
import type { TranslationKey } from '../../common/i18n/en';
import useCurveStartFrom, { type ICurveStart } from './useCurveStartFrom';
import HeardSpectrum, { type ISpectrumTap } from './HeardSpectrum';
import MenuIcon from '../icons/MenuIcon';

export interface IDspCurveCardProps {
  /** The card's element id, unique on the page. */
  id: string;
  /** The curve as it plays, or undefined while none does. */
  curve: IEqSettings | undefined;
  /** What it was before it was changed, drawn faintly behind it. */
  original?: IEqSettings;
  /** Where it came from, said beside the way back to it. */
  originName?: string;
  onRevert?: () => void;
  /** The line under the header: whose curve this is and what editing it does. */
  description: string;
  /** A draft not saved yet: the card wears the preset's violet. */
  isDraft?: boolean;
  /** Live, on every step of a drag or a dial. */
  onChange: (next: IEqSettings) => void;
  /** Once a gesture ends. */
  onCommit: () => void;
  onStart: (start: ICurveStart) => void;
  /** The layer's strength, 0 to 1.5, where the curve plays at one. */
  strength?: { value: number; onChange: (value: number) => void };
  /** The layer's own switch, where it has one. */
  power?: { isOn: boolean; onToggle: () => void };
  /**
   * The preset the curve is, by id: a genre's brings its numbered pins onto
   * the graph and an About for its notes, as the EQ page's curve had them.
   */
  presetId?: string;
}

/**
 * The rate the graph draws a band at until the output's own is known: the
 * shared-mode default, which is what nearly every output reports anyway.
 */
const UNKNOWN_OUTPUT_RATE = 48_000;

/** The curve the card draws when none plays: the grid and the spectrum alone. */
const NO_CURVE: IEqSettings = clampPresetCurve({
  ...DSP_DEFAULTS.eq,
  enabled: true,
  bands: [],
});

/**
 * One Curve card, the same wherever a preset's or a game's tone is shaped:
 * the DSP page's Curve filter, the Gaming Lab's, and a preset copy being
 * made (Ivan, 2026-12-02, "One Curve filter"). The graph is the DSP
 * Equaliser's, its dots dragged as they are there; the bands under it say
 * what each dot does, and the strip under them edits the one picked.
 *
 * It owns nothing but which band is picked: the curve, where it came from and
 * where an edit goes are its holder's, so a preset's playing curve, a game's
 * and a draft all wear the same card.
 */
const DspCurveCard = ({
  id,
  curve,
  original,
  originName,
  onRevert,
  description,
  isDraft = false,
  onChange,
  onCommit,
  onStart,
  strength,
  power,
  presetId,
}: IDspCurveCardProps) => {
  const { t } = useTranslation();
  const notes = curve ? genreNotesFor(presetId) : undefined;
  const notesName = notes ? t(notes.labelKey as TranslationKey) : undefined;
  const start = useCurveStartFrom();
  const matched = useMatchedDesign().eq;
  const sampleRate = useOutputRate('editor') ?? UNKNOWN_OUTPUT_RATE;
  // The sound as heard, not the rack's EQ tap: this curve plays after the
  // rack, and with the rack off (`HeardSpectrum.ts`).
  const hasLiveAudio = useIsLiveAudioProvided();
  const heard = useRef<ISpectrumTap | undefined>(undefined);
  const readHeard = useCallback(() => heard.current, []);
  const [, setHeardArrivals] = useState(0);
  const onHeardArrive = useCallback(
    () => setHeardArrivals((count) => count + 1),
    [],
  );
  const [picked, setPicked] = useState(0);
  const shown = curve ?? NO_CURVE;
  const selected =
    shown.bands.length === 0 ? -1 : Math.min(picked, shown.bands.length - 1);
  const isOff = power !== undefined && !power.isOn;

  // The graph shows what is heard: the curve at its strength, its dots on it.
  // Behind it, dashed, the curve it was changed from, or this one as written.
  const played = strength?.value ?? 1;
  const drawn = useMemo(() => curveAtStrength(shown, played), [shown, played]);
  const drawnBehind = useMemo(() => {
    if (original) {
      return curveAtStrength(original, played);
    }
    return played === 1 ? undefined : shown;
  }, [original, played, shown]);

  const withBands = (bands: IEqBandSettings[]): IEqSettings =>
    clampPresetCurve({ ...shown, enabled: true, bands, sourceBands: [] });

  const patchBand = (index: number, patch: Partial<IEqBandSettings>) => {
    const was = shown.bands[index];
    if (!was) {
      return;
    }
    onChange(
      withBands(
        shown.bands.map((band, at) =>
          at === index ? clampEqBand({ ...band, ...patch }, band) : band,
        ),
      ),
    );
  };

  /** A dot moved on the graph, which stands at the strength's height. */
  const patchDrawn = (index: number, patch: Partial<IEqBandSettings>) => {
    const { gainDb, ...rest } = patch;
    const written =
      gainDb === undefined ? undefined : writtenGain(gainDb, played);
    patchBand(
      index,
      written === undefined ? rest : { ...rest, gainDb: written },
    );
  };

  const addBand = () => {
    const drafts = shown.bands.map((band, at) => ({ id: String(at), band }));
    const added = newDraftBand(drafts, freeFrequency(drafts)).band;
    onChange(withBands([...shown.bands, added]));
    setPicked(shown.bands.length);
    onCommit();
  };

  const removeBand = () => {
    if (selected < 0) {
      return;
    }
    onChange(withBands(shown.bands.filter((_, at) => at !== selected)));
    onCommit();
  };

  const ink = isDraft ? ColorEnum.PRESET_EDIT : undefined;
  const layout = useCardLayout(id);

  return (
    <section
      id={id}
      className={`dsp-card dsp-curve-card${power?.isOn !== false ? ' is-active' : ''}${
        isDraft ? ' is-draft' : ''
      }`}
      aria-labelledby={`${id}-title`}
      // eslint-disable-next-line react/jsx-props-no-spreading -- what the card says of its arrangement is one group of attributes, named together
      {...cardLayoutProps(layout)}
    >
      <header className="dsp-card-header has-toolbar">
        <h3 className="dsp-card-title is-visually-hidden" id={`${id}-title`}>
          {t('dsp.curve.title')}
        </h3>
        <div className="dsp-curve-toolbar">
          <RichPick
            className="dsp-curve-start"
            entries={start.entries}
            groupLabel={start.groupLabel}
            activeId=""
            onPick={(entryId) => {
              const chosen = start.startOf(entryId);
              if (chosen) {
                onStart(chosen);
              }
            }}
            placeholder={t('dsp.curve.startFrom')}
            placeholderIcon={
              <MenuIcon name="graph" className="rich-pick__glyph" />
            }
            triggerAriaLabel={t('dsp.curve.startFrom')}
            triggerTitle={t('dsp.curve.startFromHint')}
          />
          {/* Only where there are notes to open, as on the chain's bar. */}
          {notesName !== undefined && presetId !== undefined && (
            <button
              type="button"
              className="button small subtle genre-about"
              aria-label={t('genre.notes.about', { name: notesName })}
              title={t('genre.notes.about', { name: notesName })}
              onClick={() => openGenreNotes(presetId)}
            >
              <InfoMark />
              <span className="genre-about__label">
                {t('genre.notes.aboutShort')}
              </span>
            </button>
          )}
          {/* Its place is kept while nothing is changed, so the row does not
              shift along the moment a dot is moved. */}
          <span
            className={`dsp-curve-changed${
              original && originName !== undefined ? '' : ' is-idle'
            }`}
            aria-hidden={original ? undefined : true}
          >
            <span className="dsp-curve-changed__words">
              {t('dsp.curve.changedFrom', { name: originName ?? '' })}
            </span>
            <button
              type="button"
              className="dsp-eq-step dsp-chain-restore"
              aria-label={t('dsp.curve.putBack', { name: originName ?? '' })}
              title={t('dsp.curve.putBack', { name: originName ?? '' })}
              disabled={!original || !onRevert}
              tabIndex={original ? undefined : -1}
              onClick={onRevert}
            >
              <DspBarIcon name="revert" />
            </button>
          </span>
        </div>
        <div className="dsp-card-titles">
          <p className="dsp-card-description">{description}</p>
        </div>
        {power && (
          <div className="dsp-card-power">
            <span
              className={`dsp-card-power-label${power.isOn ? ' is-on' : ''}`}
              aria-hidden="true"
            >
              {power.isOn ? t('dsp.enabled') : t('dsp.bypassed')}
            </span>
            <Switch
              id={`${id}-toggle`}
              isOn={power.isOn}
              isDisabled={false}
              handleToggle={power.onToggle}
              ariaLabel={t('dsp.curve.title')}
            />
          </div>
        )}
      </header>

      <div className="dsp-curve">
        <div className={`dsp-eq-plot dsp-curve-plot${isOff ? ' is-off' : ''}`}>
          <DspEqGraph
            eq={drawn}
            sampleRate={sampleRate}
            matched={matched}
            selected={selected}
            onSelect={setPicked}
            onChange={patchDrawn}
            onCommit={onCommit}
            // The rack's band menu offers ears and dynamics, which a curve
            // has neither of: the strip below is a curve band's whole menu.
            onMenu={(index) => setPicked(index)}
            ink={ink}
            original={drawnBehind}
            readSpectrum={hasLiveAudio ? readHeard : undefined}
          />
          {hasLiveAudio && (
            <HeardSpectrum into={heard} onArrive={onHeardArrive} />
          )}
          {curve && !isOff && (
            <DspCurveGenrePins
              presetId={presetId}
              eq={drawn}
              sampleRate={sampleRate}
              matched={matched}
            />
          )}
          {curve === undefined && (
            <p className="dsp-curve-empty">{t('dsp.curve.empty')}</p>
          )}
        </div>

        <DspCurveBandList
          bands={shown.bands}
          selected={selected}
          canAdd={shown.bands.length < PRESET_CURVE_MAX_BANDS}
          isDisabled={false}
          onSelect={setPicked}
          onAdd={addBand}
        />

        <StageLayoutProvider value={layout && { layout }}>
          <div className="dsp-curve-strip">
            {strength && (
              <div className="dsp-eq-strip-dials dsp-curve-strength">
                {/* A skin that sets the page out in groups names them, and so
                    does the window with no theme; elsewhere the name is not
                    drawn (`_dspCurve.scss`). */}
                <span className="dsp-band-title">{t('dsp.curve.title')}</span>
                <LabelledKnob
                  place="curve.curve.strength"
                  label={t('dsp.curve.strength')}
                  value={Math.round(strength.value * 100)}
                  min={0}
                  max={Math.round(CURVE_MAX_INTENSITY * 100)}
                  step={1}
                  unit="%"
                  defaultValue={100}
                  isDisabled={curve === undefined}
                  onChange={(percent) => strength.onChange(percent / 100)}
                  onCommit={onCommit}
                />
              </div>
            )}
            <DspCurveBandFields
              band={selected < 0 ? undefined : shown.bands[selected]}
              name={`${t('dsp.eq.band')} ${Math.max(0, selected) + 1}`}
              isDisabled={false}
              onPatch={(patch) => patchBand(selected, patch)}
              onCommit={onCommit}
              onRemove={removeBand}
            />
          </div>
        </StageLayoutProvider>
      </div>
    </section>
  );
};

export default DspCurveCard;
