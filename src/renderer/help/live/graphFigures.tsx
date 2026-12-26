/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import { format } from 'd3';
import { DEFAULT_GRAPH_TILT, GRAPH_TILTS } from 'common/graphAnalysis';
import { GRAPH_PALETTES } from 'common/graphStyles';
import { OWN_GROUP_TITLE, SETTINGS_GROUP_TITLE } from 'common/settingsGroups';
import {
  DEFAULT_GRAPH_FREQUENCY_RANGE,
  GRAPH_FREQUENCY_RANGES,
  GRAPH_FREQUENCY_SPANS,
} from '../../graph/graphFrequencyRanges';
import { Group, Icon } from '../../graph/GraphViewMenuFrame';
import {
  AUTO_ICON,
  COLOURING_ICON,
  PALETTE_LABEL_KEYS,
} from '../../graph/GraphLookChoices';
import ViewMenuKeys from '../../graph/ViewMenuKeys';
import ViewMenuSwitch from '../../graph/ViewMenuSwitch';
import PaletteIcon from '../../icons/PaletteIcon';
import { FluidEqProviderWrapper } from '../../utils/FluidEqContext';
import { useTranslation } from '../../utils/I18nContext';
import { SceneReel, StyleReel } from './graphReels';
import { HelpEqGraphCard } from './HelpEqGraph';
import helpEqState from './helpEqState';
import aurora from '../../../../assets/tour/scene-aurora.jpg';

/**
 * The graph chapter's figures (`helpChapters/visuals.ts`): the EQ page's
 * graph with its options out, on a standard style and on a scene, and its
 * View menu open.
 *
 * The plot is `HelpEqGraph`'s (the graph's own `Chart`, made-up bands). The
 * options — the gallery reel along the plot's foot with the look's credit
 * and its switches, and the View menu — are their markup, class for class
 * (`GraphGallery`, `LightingToggle`, `GraphWallpaperToggle`, `SceneLikeButton`, `GraphViewMenu`, `GraphScaleChoices`), around the
 * menu's own groups and switches: the real ones read and change the reader's
 * graph settings, their scenes and their likes. A scene is a still the app
 * already ships, laid where its canvas would be.
 */

const nothing = () => undefined;

const GRAPH = { width: 1180, height: 400 };
const VALUE = helpEqState();

/** The graph with its options out, on a standard style. */
export function GraphStyleDrawing() {
  return (
    <FluidEqProviderWrapper value={VALUE}>
      <HelpEqGraphCard size={GRAPH} isIdle={false}>
        <StyleReel />
      </HelpEqGraphCard>
    </FluidEqProviderWrapper>
  );
}

/** The graph with its options out, on a scene: its still under the plot. */
export function GraphSceneDrawing() {
  return (
    <FluidEqProviderWrapper value={VALUE}>
      <div style={{ position: 'relative' }}>
        <img
          src={aurora}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
        <HelpEqGraphCard size={GRAPH} isIdle={false}>
          <SceneReel />
        </HelpEqGraphCard>
      </div>
    </FluidEqProviderWrapper>
  );
}

/** The frequency ranges, written as `GraphScaleChoices` writes them. */
const shortHz = format('~s');
const FREQUENCY_SPANS = GRAPH_FREQUENCY_RANGES.map((range) => {
  const [low, high] = GRAPH_FREQUENCY_SPANS[range];
  return `${shortHz(low)}–${shortHz(high)}`;
});

/** A row of choices, as `GraphScaleChoices` writes one. */
const ChoiceRow = ({
  icon,
  name,
  keys,
  value,
  choices,
  chosen,
}: {
  icon: ReactNode;
  name: string;
  keys?: readonly string[];
  /** The choice made, in words, where the choices are pictures. */
  value?: string;
  /** Each by its name, with its picture where it has one. */
  choices: readonly (string | readonly [string, ReactNode])[];
  chosen: number;
}) => (
  <div className="graph-view-menu__slider graph-view-menu__slider--switch">
    <svg className="graph-view-menu__icon" viewBox="0 0 16 16" aria-hidden>
      {icon}
    </svg>
    <span>
      {name}
      {value !== undefined && (
        <span className="graph-view-menu__chosen">{value}</span>
      )}
      <ViewMenuKeys keys={keys} />
    </span>
    <span className="segmented graph-view-menu__choice" role="radiogroup">
      {choices.map((choice, at) => {
        const [label, picture] =
          typeof choice === 'string' ? [choice, choice] : choice;
        return (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={at === chosen}
            aria-label={label}
            className={`segmented__option${at === chosen ? ' is-selected' : ''}`}
          >
            {picture}
          </button>
        );
      })}
    </span>
  </div>
);

/**
 * The graph's scale, as `GraphScaleChoices` writes its two rows: the
 * frequency range and the analyser's slope, on the window's defaults unless
 * told otherwise. The Studio's plate opens the same two (`StudioScaleMenu`).
 */
export const ScaleChoiceRows = ({
  range = DEFAULT_GRAPH_FREQUENCY_RANGE,
  tilt = DEFAULT_GRAPH_TILT,
}: {
  range?: (typeof GRAPH_FREQUENCY_RANGES)[number];
  tilt?: (typeof GRAPH_TILTS)[number];
}) => {
  const { t } = useTranslation();
  return (
    <>
      <ChoiceRow
        icon={
          <path d="M1.5 13.5h13M3 13.5v-3M6 13.5V8M10 13.5V5M13 13.5V2.5" />
        }
        name={t('graph.frequencyRange')}
        choices={FREQUENCY_SPANS}
        chosen={GRAPH_FREQUENCY_RANGES.indexOf(range)}
      />
      <ChoiceRow
        icon={<path d="M1.5 12.5l13-6M1.5 13.5h13" />}
        name={t('graph.analyserSlope')}
        choices={GRAPH_TILTS.map((each) =>
          each === 0 ? t('look.off') : String(each),
        )}
        chosen={GRAPH_TILTS.indexOf(tilt)}
      />
    </>
  );
};

/** The View menu, open, as `GraphViewMenu` lays it out on a standard style. */
const ViewMenuList = () => {
  const { t } = useTranslation();
  return (
    <div
      className="graph-view-menu__list is-left"
      role="menu"
      style={{ position: 'static' }}
    >
      <Group title={t(OWN_GROUP_TITLE.graph)} isOpen isFirst onToggle={nothing}>
        <button type="button" role="menuitemradio" aria-checked={false}>
          <Icon>
            <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
          </Icon>
          <span>{t('graph.view.fullscreen')}</span>
          <kbd>Ctrl+F</kbd>
        </button>
      </Group>
      <Group title={t(SETTINGS_GROUP_TITLE.picture)} isOpen onToggle={nothing}>
        {(['graph.curve.eq', 'graph.curve.total'] as const).map((curve) => (
          <ViewMenuSwitch
            key={curve}
            icon={<path d="M1.5 11c2.2 0 3-6 5.2-6s3 6 5.2 6 2.6-3 2.6-3" />}
            name={t(curve)}
            isOn
            onToggle={nothing}
          />
        ))}
        <ViewMenuSwitch
          icon={<path d="M2 2.5h12v7H9l-3 3v-3H2zM5 5h6M5 7h4" />}
          name={t('graph.switch.eqLabels')}
          isOn={false}
          onToggle={nothing}
        />
        <ViewMenuSwitch
          icon={<path d="M2.5 4h2M2.5 8h2M2.5 12h2M7 4h6.5M7 8h6.5M7 12h6.5" />}
          name={t('graph.switch.legend')}
          isOn
          onToggle={nothing}
        />
        <ViewMenuSwitch
          icon={
            <path d="M1.5 8c1.6 0 1.6-4 3.2-4s1.6 8 3.2 8 1.6-8 3.2-8 1.6 4 3.2 4" />
          }
          name={t('graph.switch.wave')}
          keys={['Ctrl+W', 'Ctrl+S']}
          isOn
          onToggle={nothing}
        />
        <ViewMenuSwitch
          icon={
            <path d="M2.5 2.5h11v11h-11zM2.5 6.2h11M2.5 9.8h11M6.2 2.5v11M9.8 2.5v11" />
          }
          name={t('graph.switch.grid')}
          keys={['Ctrl+G']}
          isOn
          onToggle={nothing}
        />
        <ScaleChoiceRows />
        <ChoiceRow
          icon={<path d="M2 8h12M5 5l-3 3 3 3M11 5l3 3-3 3" />}
          name={t('graph.orientation.title')}
          keys={['Ctrl+I']}
          choices={[
            t('graph.orientation.choice.up'),
            t('graph.orientation.choice.down'),
            t('graph.orientation.choice.mirrored'),
            t('graph.orientation.choice.centred'),
          ]}
          chosen={0}
        />
      </Group>
      <Group
        title={t(SETTINGS_GROUP_TITLE.visualizer)}
        isOpen
        onToggle={nothing}
      >
        <button type="button" role="menuitem">
          <Icon>
            <path d="M6 3.5l4 4.5-4 4.5" />
          </Icon>
          <span>{t('graph.style.next')}</span>
          <kbd>Space</kbd>
        </button>
        <button type="button" role="menuitem">
          <Icon>
            <path d="M10 3.5l-4 4.5 4 4.5" />
          </Icon>
          <span>{t('graph.style.previous')}</span>
          <kbd>Ctrl+Space</kbd>
        </button>
        <ChoiceRow
          icon={COLOURING_ICON}
          name={t('look.palette.cycle')}
          value={t(PALETTE_LABEL_KEYS.rainbow)}
          choices={GRAPH_PALETTES.map(
            (palette) =>
              [
                t(PALETTE_LABEL_KEYS[palette]),
                <PaletteIcon key={palette} palette={palette} />,
              ] as const,
          )}
          chosen={GRAPH_PALETTES.indexOf('rainbow')}
        />
        <ChoiceRow
          icon={AUTO_ICON}
          name={t('graph.autoSwitch.label')}
          choices={[t('graph.autoSwitch.choiceOff'), '30s', '60s', '120s']}
          chosen={0}
        />
      </Group>
      <Group
        title={`${t(SETTINGS_GROUP_TITLE.drawing)} · ${t('graph.family.scenes')}`}
        isOpen={false}
        onToggle={nothing}
      >
        {null}
      </Group>
    </div>
  );
};

/** The View menu open from the graph's corner. */
export function GraphViewMenuDrawing() {
  return (
    <div
      className="graph-view-menu"
      style={{ position: 'relative', width: 380 }}
    >
      <ViewMenuList />
    </div>
  );
}
