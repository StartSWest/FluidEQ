/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { DSP_DEFAULTS } from 'common/dsp/chain';
import { DSP_PRESETS } from 'common/dsp/presets';
import type { IEngineLatency } from 'common/engineHealth';
import type { TranslationKey } from 'common/i18n';
import type { ReactNode } from 'react';
import TitleRate from '../../components/TitleRate';
import DspBarIcon from '../../dsp/DspBarIcon';
import DspMaximizerCard from '../../dsp/DspMaximizerCard';
import DspRackSwitches from '../../dsp/DspRackSwitches';
import DspSideTabs from '../../dsp/DspSideTabs';
import useBarWords from '../../dsp/useBarWords';
import { InfoMark } from '../../dsp/GenreNotesParts';
import { DSP_RAIL_INITIAL_WIDTH } from '../../dsp/openSection';
import type { TDspSection } from '../../dsp/sections';
import VoicingIcon from '../../icons/VoicingIcon';
import type { ILibraryRailWidth } from '../../library/LibraryRailSplitter';
import SoundTuneMark from '../../soundChat/SoundTuneMark';
import { useTranslation } from '../../utils/I18nContext';
import RichPick from '../../widgets/RichPick';
import { StudioRailPin, StudioRailUnderBar } from '../../widgets/StudioRail';
import '../../styles/Dsp.scss';

/**
 * The DSP chapter's page, laid out as `DspPanel` lays it out: the whole
 * chain's bar across the card — the rail's pin, the page's name and rate,
 * the chain's preset and the rack's switches — and under its hairline the
 * stages down the rail with one stage open beside it.
 *
 * The rail, the rack's switches and the stage are the page's own
 * components. The chain's bar is `DspChainPresetBar`'s markup, class for
 * class, around the same `RichPick`: the bar itself lists the reader's own
 * chains and favourites and reads their preset scope, which a picture must
 * not. A made-up rack plays: the Pop chain with its stages on, the
 * Maximizer open.
 */

const nothing = () => undefined;

/** Which stages read as on in the rail: the Pop chain's, and the Normalizer. */
const ENABLED: Record<TDspSection, boolean> = {
  normalizer: true,
  denoise: false,
  deEsser: true,
  dialogue: false,
  exciter: true,
  bassForge: false,
  // Pop plays its tone as a curve in the main EQ.
  headset: false,
  curve: true,
  eq: true,
  knobEq: false,
  footsteps: false,
  bassPunch: true,
  dimension: true,
  room: false,
  dynamics: true,
  maximizer: true,
  master: false,
  crossfade: false,
};

/**
 * What the engine would list for them, made up: every filter that can be on in
 * the drawing answers, and the two that look ahead say so.
 */
const LATENCY: IEngineLatency = {
  rate: 48000,
  frames: 384,
  parts: [
    { stage: 'leveler', frames: 0 },
    { stage: 'curve', frames: 0 },
    { stage: 'deEsser', frames: 128 },
    { stage: 'exciter', frames: 0 },
    { stage: 'linearEq', frames: 0 },
    { stage: 'bassPunch', frames: 0 },
    { stage: 'dimension', frames: 0 },
    { stage: 'dynamics', frames: 0 },
    { stage: 'maximizer', frames: 256 },
    { stage: 'master', frames: 0 },
  ],
};

/** The rail at the width a new install opens it at. */
const RAIL: ILibraryRailWidth = {
  width: DSP_RAIL_INITIAL_WIDTH,
  isResizing: false,
  storageKey: 'help-dsp-rail',
  setWidth: nothing,
  setIsResizing: nothing,
};

const MAXIMIZER = { ...DSP_DEFAULTS.maximizer, enabled: true, driveDb: 4 };

/**
 * The chain bar's four actions, as `DspChainPresetBar` writes them; Tune
 * with AI follows them there, drawn after them here.
 */
const TRANSFER: readonly {
  icon: 'reset' | 'save' | 'share' | 'import';
  label: TranslationKey;
}[] = [
  { icon: 'reset', label: 'dsp.eqPreset.reset' },
  { icon: 'save', label: 'dsp.eqSave.save' },
  { icon: 'share', label: 'dsp.eqPreset.export' },
  { icon: 'import', label: 'dsp.eqPreset.import' },
];

interface IDspPageProps {
  /**
   * What the chain's picker names in place of Pop: a preset that is in no
   * list, as Tune with AI's draft and a song's own preset are.
   */
  playing?: string;
  /** The factory preset the chain's picker names: Pop where none is said. */
  presetId?: 'pop' | 'jazz';
  /** Tune with AI's key lit, its pane open beside the page. */
  isTuning?: boolean;
  /** That pane's room, at the page's right. */
  pane?: ReactNode;
  /**
   * A stage open in place of the Maximizer, for a walk of that stage: its
   * row lit in the rail, switched on or not, and its card beside it.
   */
  open?: { section: TDspSection; isOn: boolean; card: ReactNode };
}

function ChainBar({
  playing,
  presetId = 'pop',
  isTuning = false,
}: Omit<IDspPageProps, 'pane' | 'open'>) {
  const { t } = useTranslation();
  return (
    <div className="dsp-presets dsp-eq-bar">
      <div className="dsp-eq-preset dsp-eq-preset-first">
        <span className="dsp-eq-preset-label">{t('dsp.wholeChain')}</span>
        <RichPick
          entries={DSP_PRESETS.filter((preset) =>
            ['pop', 'rock', 'jazz'].includes(preset.id),
          ).map((preset) => ({
            id: preset.id,
            name: t(preset.labelKey as TranslationKey),
            hint: '',
            group: '',
            icon: null,
          }))}
          groupLabel={() => ''}
          activeId={playing === undefined ? presetId : ''}
          onPick={nothing}
          placeholder={playing ?? t('dsp.eqPreset.custom')}
          placeholderIcon={<VoicingIcon className="rich-pick__glyph" />}
          triggerAriaLabel={t('dsp.presets')}
          triggerTitle={t('dsp.presets')}
        />
        <button
          type="button"
          className="dsp-eq-step"
          aria-label={t('dsp.eqPreset.previous')}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 3 5 8l5 5" />
          </svg>
        </button>
        <button
          type="button"
          className="dsp-eq-step"
          aria-label={t('dsp.eqPreset.next')}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m6 3 5 5-5 5" />
          </svg>
        </button>
        {playing === undefined && (
          <button type="button" className="button small subtle genre-about">
            <InfoMark />
            <span className="genre-about__label">
              {t('genre.notes.aboutShort')}
            </span>
          </button>
        )}
      </div>
      <div className="dsp-eq-transfer dsp-chain-transfer">
        {TRANSFER.map(({ icon, label }) => (
          <button key={icon} type="button" className="button small subtle">
            <DspBarIcon name={icon} />
            {t(label)}
          </button>
        ))}
        <button
          type="button"
          className={`button small subtle dsp-tune-key${isTuning ? ' is-on' : ''}`}
        >
          <SoundTuneMark work={undefined} />
          {t('soundChat.title')}
        </button>
      </div>
    </div>
  );
}

/** The page, as What's New walks it with Tune with AI beside it. */
export const DspPageDrawing = ({
  playing,
  presetId,
  isTuning,
  pane,
  open,
}: IDspPageProps) => {
  const { t } = useTranslation();
  // The page's own rule: the chain's actions lose their words before the
  // bar would wrap, which a long language does at this width.
  const bar = useBarWords(t);
  return (
    // Tall enough for the rail's last row: the page is the window's height in
    // the app, and here as tall as the stage beside the rail asks.
    <div className="dsp-studio" style={{ minHeight: 850 }}>
      <header
        className={`dsp-header dsp-studio__bar${bar.showWords ? ' has-words' : ''}`}
      >
        <div className="dsp-header-line" ref={bar.lineRef}>
          <div className="dsp-studio__bar-lead">
            <StudioRailPin isPinned onPinnedChange={nothing} />
            <h2 className="dsp-title">
              {t('dsp.title')}
              <TitleRate rate={48000} />
            </h2>
          </div>
          <ChainBar playing={playing} presetId={presetId} isTuning={isTuning} />
          <DspRackSwitches
            isSystemWide={false}
            engineVersion={undefined}
            reportedGameMode={undefined}
            delay={undefined}
            allChannels
            isRoomOn={false}
            isRackEngaged
            isRackLive
            onToggleSurround={nothing}
            onTogglePower={nothing}
          />
        </div>
      </header>
      <StudioRailUnderBar rail={RAIL} isPinned onPinnedChange={nothing}>
        <DspSideTabs
          active={open?.section ?? 'maximizer'}
          onSelect={nothing}
          enabled={open ? { ...ENABLED, [open.section]: open.isOn } : ENABLED}
          changed={[]}
          onToggle={nothing}
          filtersDisabled={false}
          eqLayersDisabled={false}
          playbackDisabled={false}
          latency={LATENCY}
          linear={{ curve: false, headset: false }}
        />
      </StudioRailUnderBar>
      <div className="dsp-panel dsp-studio__main">
        <div className="dsp-stage">
          {open?.card ?? (
            <DspMaximizerCard
              maximizer={MAXIMIZER}
              onPatch={nothing}
              onCommit={nothing}
              onToggle={nothing}
            />
          )}
        </div>
      </div>
      {pane}
    </div>
  );
};

export default function DspOverviewDrawing() {
  return <DspPageDrawing />;
}
