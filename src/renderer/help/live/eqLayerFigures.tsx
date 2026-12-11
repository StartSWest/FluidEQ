/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type CSSProperties, useMemo, type ReactNode } from 'react';
import type { IEqCuts } from 'common/constants';
import { DSP_PRESETS } from 'common/dsp/presets';
import type { ITone } from 'common/tone';
import {
  dspPresetName,
  dspPresetRowHint,
  type IDspCatalogEntry,
} from '../../dsp/dspPresetCatalog';
import EqToneTab from '../../eq/EqToneTab';
import LayerTabRow, { type ILayerTab } from '../../eq/LayerTabRow';
import { type TEqLayerTab } from '../../eq/eqLayerTab';
import { PeopleRailGroups } from '../../eq/people/PeopleRail';
import { type TPeopleGroup } from '../../eq/people/usePeopleTab';
import { FactoryPresetNotes } from '../../eq/presetCard/PresetNotes';
import PresetTile from '../../eq/presetCard/PresetTile';
import type { IPresetCurveDesign } from '../../eq/presetCard/presetCardDrawing';
import { createLayerLines } from '../../graph/layerLines';
import Chevron from '../../icons/Chevron';
import MenuIcon from '../../icons/MenuIcon';
import { FluidEqProviderWrapper } from '../../utils/FluidEqContext';
import { useTranslation } from '../../utils/I18nContext';
import helpEqState, { HELP_EQ_FILTERS } from './helpEqState';

/**
 * The EQ page's other two tabs, for the EQ chapter (`helpChapters/sound.ts`):
 * the Tone, and the presets.
 *
 * The tab row is the page's own (`LayerTabRow`), and so are the Tone's dials
 * (`EqToneTab`, handed a made-up Tone that turns nothing), the preset cards
 * (`PresetTile`), Featured and Community in the rail (`PeopleRailGroups`)
 * and what a preset does (`FactoryPresetNotes`), all fed FluidEQ's own
 * presets and made-up counts. The tools at the row's end, and the Preset
 * tab's groups, are their markup, class for class, as `EqLayerTools`,
 * `CurvesPicker`, `EqPresetSearch`, `NewPresetButton` and `EqPresetTab` draw
 * them: those read the reader's own presets, curves and search, and act.
 */

const nothing = () => undefined;
const nowhere = async () => undefined;

/** As wide as the page's column in the EQ chapter's other figures. */
const PAGE_WIDTH = 1180;

/** A Tone somebody has set: a little warmth, a touch of air, a rumble cut. */
const TONE: ITone = { bass: 2.5, mid: -1, treble: 1.5, tilt: -1.5 };
const CUTS: IEqCuts = { low: 12, high: 0 };

const TONE_STATE = { ...helpEqState(), tone: TONE, eqCuts: CUTS };

/**
 * How the cards draw their curves: the made-up EQ's mode, treble played as
 * drawn, at 48 kHz. `usePresetCurveDesign` asks the reader's engine for the
 * last two, which a picture never does.
 */
const CURVE_DESIGN: IPresetCurveDesign = {
  key: 'help',
  lines: createLayerLines(TONE_STATE, { eq: true, curves: true }, 48000),
};

/** The three tabs, each with what it holds, as `useEqLayerTabList` makes them. */
const useTabs = (preset: string): ILayerTab<TEqLayerTab>[] => {
  const { t } = useTranslation();
  // The Tone tab says nothing, as on the page.
  const tabs: [TEqLayerTab, ILayerTab<TEqLayerTab>['icon'], string, string?][] =
    [
      [
        'bands',
        'eqBars',
        t('eq.tabs.bands'),
        String(Object.keys(HELP_EQ_FILTERS).length),
      ],
      ['preset', 'genre', t('eq.tabs.preset'), preset],
      ['tone', 'waveform', t('eq.tone')],
    ];
  return tabs.map(([key, icon, label, meta]) => ({
    key,
    icon,
    label,
    meta,
    tabId: `help-eq-layer-tab-${key}`,
  }));
};

/**
 * The tab row and, under it, the open tab's page, as the EQ page holds them,
 * `height` tall: the page's divider sets that height, and the Preset tab
 * fills it rather than growing to its contents.
 */
const LayerPage = ({
  active,
  preset,
  height,
  tools,
  children,
}: {
  active: TEqLayerTab;
  preset: string;
  height: number;
  tools: ReactNode;
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <div
      className="center-workspace is-graph-first"
      style={{ width: PAGE_WIDTH, height }}
    >
      <div
        className="middle-content"
        style={{ '--editor-height': `${height}px` } as CSSProperties}
      >
        <div className="workspace-tab-panel workspace-tab-panel--eq">
          <div className="workspace-tab-panel__row">
            <LayerTabRow
              tabs={useTabs(preset)}
              active={active}
              onSelect={nothing}
              ariaLabel={t('eq.tabs.aria')}
              tools={tools}
            />
          </div>
          <div className="workspace-tab-panel__scroll">{children}</div>
        </div>
      </div>
    </div>
  );
};

/** The curves menu's key, as `CurvesPicker` draws it on a tool row. */
const CurvesKey = () => {
  const { t } = useTranslation();
  return (
    <span className="eq-mode is-subtle active-layers__picker">
      <button
        type="button"
        className="button small subtle eq-mode__main active-layers__trigger"
        aria-haspopup="menu"
      >
        <span className="active-layers__dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="eq-toolbar__word">{t('graph.curves')}</span>
        <Chevron />
      </button>
    </span>
  );
};

/** The made-up Tone's dials do nothing: the figure is a picture. */
const TONE_ACTIONS = {
  tone: TONE,
  isToneDisabled: false,
  turnTone: nowhere,
  resetTone: nowhere,
};

/**
 * The Tone tab: the cuts either side of Bass, Mid, Treble and Tilt, and the
 * line the Tone is drawn as; its tools are the curves menu and Reset Tone.
 */
export function EqToneDrawing() {
  const { t } = useTranslation();
  return (
    <FluidEqProviderWrapper value={TONE_STATE}>
      <LayerPage
        active="tone"
        preset={t('voicing.none')}
        height={320}
        tools={
          <>
            <CurvesKey />
            <span className="eq-layer-tabs__rule" aria-hidden="true" />
            <button
              type="button"
              className="button small subtle eq-tone-reset"
              aria-label={t('eq.tone.reset')}
            >
              <MenuIcon name="reset" className="eq-toolbar__icon" />
              <span>{t('eq.tone.reset')}</span>
            </button>
          </>
        }
      >
        <div className="eq-layer-panel">
          <EqToneTab actions={TONE_ACTIONS} />
        </div>
      </LayerPage>
    </FluidEqProviderWrapper>
  );
}

/** The genre playing, its notes open beside the grid: the first of them. */
const PLAYING = 'pop';

/** How many genre cards the grid shows: three rows of the page's own grid. */
const SHOWN = 9;

/** The rail's own groups, with made-up counts of the reader's own. */
const GROUPS = [
  ['dsp.eqPreset.saved', 3],
  ['dsp.favorites.title', 5],
  ['dsp.quick.classics', 17],
] as const;

/** Featured and Community, as the forum's feed has them. */
const PEOPLE: readonly TPeopleGroup[] = ['featured', 'community'];
const PEOPLE_TOTALS: Readonly<Record<TPeopleGroup, number>> = {
  featured: 12,
  community: 148,
};

/**
 * The Preset tab, on Genres: the groups down the side with Featured and
 * Community under them, the genre presets' cards, and what the one playing
 * does; its tools are the search and New preset.
 */
const PresetPage = () => {
  const { t } = useTranslation();
  const genres = useMemo<IDspCatalogEntry[]>(
    () =>
      DSP_PRESETS.filter((preset) => preset.group === 'genre')
        .slice(0, SHOWN)
        .map((preset) => ({ ...preset, name: dspPresetName(preset, t) })),
    [t],
  );
  const genreCount = DSP_PRESETS.filter(
    (preset) => preset.group === 'genre',
  ).length;
  const playing = genres.find((preset) => preset.id === PLAYING) ?? genres[0];
  return (
    <LayerPage
      active="preset"
      preset={playing?.name ?? t('voicing.none')}
      height={580}
      tools={
        <>
          <div className="eq-preset-search">
            <svg
              className="eq-toolbar__icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM20 20l-4.6-4.6" />
            </svg>
            <input
              type="search"
              readOnly
              value=""
              placeholder={t('eq.preset.search')}
              aria-label={t('eq.preset.search')}
            />
          </div>
          <button
            type="button"
            className="button small subtle own-preset-new-tool"
          >
            <MenuIcon name="plus" className="eq-toolbar__icon" />
            <span className="eq-toolbar__word">{t('eq.own.new')}</span>
          </button>
        </>
      }
    >
      <div className="eq-layer-panel eq-layer-panel--preset">
        <div className="eq-preset-tab">
          <nav
            className="eq-preset-tab__groups"
            aria-label={t('eq.preset.groups')}
          >
            {GROUPS.map(([label, count]) => (
              <button
                key={label}
                type="button"
                className="eq-preset-tab__group"
                aria-pressed={false}
              >
                <span>{t(label)}</span>
                <span className="eq-preset-tab__count">{count}</span>
              </button>
            ))}
            <button type="button" className="eq-preset-tab__group" aria-pressed>
              <span>{t('voicing.groupGenre')}</span>
              <span className="eq-preset-tab__count">{genreCount}</span>
            </button>
            <PeopleRailGroups
              groups={PEOPLE}
              active={undefined}
              listOf={(group) => ({
                state: 'ready',
                presets: [],
                total: PEOPLE_TOTALS[group],
                hasMore: false,
              })}
              onPick={nothing}
            />
          </nav>
          <div className="eq-preset-tab__list">
            <div className="eq-preset-tab__head">
              <strong>{t('voicing.groupGenre')}</strong>
              <span>{t('eq.preset.count', { count: genreCount })}</span>
            </div>
            <div className="eq-preset-tab__grid">
              {genres.map((preset) => (
                <PresetTile
                  key={preset.id}
                  preset={preset}
                  hint={dspPresetRowHint(preset, t)}
                  isPlaying={preset.id === playing?.id}
                  isDisabled={false}
                  isFavourite={false}
                  starLabel={t('library.playlist.addToFavorites')}
                  design={CURVE_DESIGN}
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
              {playing && (
                <FactoryPresetNotes
                  preset={playing}
                  isDisabled={false}
                  onEditCopy={nothing}
                />
              )}
            </div>
          </aside>
        </div>
      </div>
    </LayerPage>
  );
};

export function EqPresetDrawing() {
  return (
    <FluidEqProviderWrapper value={TONE_STATE}>
      <PresetPage />
    </FluidEqProviderWrapper>
  );
}
