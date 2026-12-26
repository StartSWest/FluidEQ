/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IEngineLatency } from 'common/engineHealth';
import { pieceOfStage, pressForDevice } from '../device/aheadDevices';
import { approachDevice } from '../device/wornDevices';
import { useTranslation } from '../utils/I18nContext';
import { formatLatencyMs } from '../components/LatencyReadout';
import DspRailRow from './DspRailRow';
import DspSectionIcon from './DspSectionIcon';
import { railDelayFrames, type ILinearLayers } from './railDelays';
import {
  DSP_HEADSET_SECTIONS,
  DSP_LEVEL_SECTIONS,
  DSP_OUTPUT_SECTIONS,
  DSP_PLAYBACK_SECTIONS,
  DSP_SECTIONS,
  TDspSection,
} from './sections';

interface IDspSideTabsProps {
  active: TDspSection;
  onSelect: (section: TDspSection) => void;
  /** Which processors are switched on, so the rail can show it at a glance. */
  enabled: Record<TDspSection, boolean>;
  /** The filters changed since their preset was picked (`changedStages`). */
  changed: readonly TDspSection[];
  /** A stage's own switch on its row: what the card's power switch does. */
  onToggle: (section: TDspSection) => void;
  /**
   * Root bypass puts the filters' controls out of reach, never the playback
   * transition's. Their pages can always be opened.
   */
  filtersDisabled: boolean;
  /**
   * The Curve and the headset correction, which are the main EQ's and play
   * with the rack off: out of reach only while the main EQ plays nowhere
   * (FluidEQ switched off, or its engine not running).
   */
  eqLayersDisabled: boolean;
  /** Transitions belong to Library playback, including its browser fallback. */
  playbackDisabled: boolean;
  /** The delay of the output on the page, stage by stage; none while unknown. */
  latency?: IEngineLatency;
  linear: ILinearLayers;
}

/**
 * The rail down the side of the DSP page: the source level in a group of its
 * own, the filters in signal order, the output level in a group of its own,
 * then the player transition in its own group. Those three groups are what no
 * preset sets.
 *
 * Stacking every processor on one scrolling page put four cards and forty-one
 * knobs in front of someone who wanted to move one — the EQ alone was eighteen
 * of them. One processor at a time, each with the whole page, is what every
 * plugin host does and for the same reason.
 *
 * Each row's switch is the processor's own enabled state, not the selection,
 * and turns it as the card's power switch does (`dspStageSwitch`). Reading
 * "which of these are doing something" has to be possible without visiting
 * each one, or the rail is just a list of names; folded to its glyphs, the
 * lamp on each glyph's corner says it.
 */
const DspSideTabs = ({
  active,
  onSelect,
  enabled,
  changed,
  onToggle,
  filtersDisabled,
  eqLayersDisabled,
  playbackDisabled,
  latency,
  linear,
}: IDspSideTabsProps) => {
  const { t } = useTranslation();
  /** A dash where nothing is measured: off, or not known. Never a guess. */
  const delayText = (id: TDspSection): string => {
    const frames = enabled[id]
      ? railDelayFrames(id, latency, linear)
      : undefined;
    return latency && frames !== undefined
      ? t('dsp.latency.ms', { ms: formatLatencyMs(frames, latency.rate) })
      : '—';
  };
  const renderTab = ({ id, labelKey }: (typeof DSP_SECTIONS)[number]) => {
    // The Curve and the headset correction play with the rack off
    // (`DspPanel`), so they stay in reach while the main EQ plays at all.
    let disabled = filtersDisabled;
    if (id === 'crossfade') {
      disabled = playbackDisabled;
    } else if (id === 'curve' || id === 'headset') {
      disabled = eqLayersDisabled;
    }
    return (
      <DspRailRow
        key={id}
        name={t(labelKey)}
        isActive={id === active}
        isOff={!enabled[id]}
        power={{
          id: `dsp-rail-${id}`,
          isOn: enabled[id],
          // Out of reach exactly when the card's own switch is: the stage
          // area is inert then (`DspPanel`).
          isDisabled: disabled,
          onToggle: () => onToggle(id),
        }}
      >
        <button
          type="button"
          data-dsp-section={id}
          // Quiet while its stage is out of reach, and still a way to it: a
          // page is looked at with the rack off too (Ivan, 2026-12-22: "I
          // should be able to click any disabled filter in the disabled full
          // dsp"). What is on it stays out of reach (`DspPanel`).
          className={`dsp-rail-tab${id === active ? ' is-active' : ''}${
            enabled[id] ? ' is-on' : ''
          }${disabled ? ' is-out-of-reach' : ''}`}
          aria-current={id === active ? 'true' : undefined}
          // The name is hidden by CSS on a narrow window, so the button would
          // be left with nothing an assistive reader could announce.
          title={t(labelKey)}
          onPointerEnter={() => approachDevice('rack', pieceOfStage(id))}
          onPointerDown={() => {
            if (id !== active) {
              pressForDevice('dsp', pieceOfStage(id));
            }
          }}
          onClick={() => onSelect(id)}
        >
          <DspSectionIcon section={id} />
          {/* A word only the open rail says (`StudioRail`); folded to its
              glyphs, the title above names the button. */}
          <span className="dsp-rail-name studio-rail__word">{t(labelKey)}</span>
          {/* Changed since the preset was picked: the mockup's dot. */}
          {changed.includes(id) && (
            <span
              className="dsp-rail-changed studio-rail__word"
              role="img"
              aria-label={t('dsp.rail.changed')}
              title={t('dsp.rail.changed')}
            />
          )}
          {/* What it holds the sound back by, as on the Mic's rail. A
              crossfade is the player's and delays nothing: its column stays
              empty, so the switches keep to one line. */}
          <span
            className="dsp-rail-delay studio-rail__word"
            // Not part of the button's name: the page's own delay says every
            // stage's by its name (`LatencyReadout`).
            aria-hidden="true"
          >
            {id === 'crossfade' ? null : delayText(id)}
          </span>
          {/* Seen only where the row's switch is not shown, the rack's
              narrowest layouts (`_dspEqSizes.scss`); folding the rail swaps
              nothing (`_dspStudio.scss`). */}
          <span
            className="dsp-rail-lamp"
            aria-hidden="true"
            title={enabled[id] ? t('dsp.enabled') : undefined}
          />
        </button>
      </DspRailRow>
    );
  };

  return (
    <nav className="dsp-rail" aria-label={t('dsp.title')}>
      <div className="dsp-rail-level">
        <span className="dsp-rail-group-label">{t('dsp.rail.levelGroup')}</span>
        {DSP_LEVEL_SECTIONS.map(renderTab)}
      </div>
      <div className="dsp-rail-level dsp-rail-headset">
        <span className="dsp-rail-group-label">
          {t('dsp.rail.headsetGroup')}
        </span>
        {DSP_HEADSET_SECTIONS.map(renderTab)}
      </div>
      {/* Named as the groups either side are: with no rule between them, a
          heading is what parts the filters from the source level above. A
          sibling of the rows, not their child one, so the rows' cascade
          (`stagger-in` on `.dsp-rail-processors > .dsp-rail-row`) still
          counts the filters alone. */}
      <span className="dsp-rail-group-label dsp-rail-filters-label">
        {t('dsp.rail.filtersGroup')}
      </span>
      <div className="dsp-rail-processors">{DSP_SECTIONS.map(renderTab)}</div>
      <div className="dsp-rail-output">
        <span className="dsp-rail-group-label">
          {t('dsp.rail.outputGroup')}
        </span>
        {DSP_OUTPUT_SECTIONS.map(renderTab)}
      </div>
      <div className="dsp-rail-playback">
        <span className="dsp-rail-group-label">
          {t('library.playbackOptions')}
        </span>
        {DSP_PLAYBACK_SECTIONS.map(renderTab)}
      </div>
    </nav>
  );
};

export default DspSideTabs;
