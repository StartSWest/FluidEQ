/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { CSSProperties, ReactNode } from 'react';
import {
  MAX_BAR_GAP,
  MAX_RELEASE_MS,
  MIN_BAR_GAP,
  MIN_RELEASE_MS,
  type ICustomLook,
} from 'common/customLooks';
import { MAX_GRAPH_COLUMNS, MIN_GRAPH_COLUMNS } from 'common/graphStyles';
import type { TranslationKey } from 'common/i18n';
import { lookStopsFromColours } from 'common/lookGradient';
import type { IScenePaletteValue } from 'common/scenePalette';
import DialogClose from '../../components/DialogClose';
import {
  PALETTE_CHOICES,
  seedLookColours,
  SettingRow,
  SettingSlider,
} from '../../components/LookDesignerParts';
import {
  LookGradientBar,
  LookGradientChips,
} from '../../components/LookGradient';
import { Group } from '../../graph/GraphViewMenuFrame';
import StudioPalette from '../../studio/StudioPalette';
import { useTranslation } from '../../utils/I18nContext';
import rangeFill from '../../utils/rangeFill';
import { useWindowColours } from '../../utils/windowInk';
import '../../styles/LookDesigner.scss';

/**
 * What Edit look opens beside the look's name, for a picture: a scene's own
 * panel (`SceneLookMenu`, `GraphViewSceneGroups`) and a style's editor
 * (`LookDesigner`), on made-up settings. The groups, the colour strip, the
 * gradients and the rows are those panels' own parts; the panels themselves
 * read and change the reader's scene, style and saved looks.
 */

const nothing = () => undefined;

const Glyph = ({ children }: { children: ReactNode }) => (
  <svg className="graph-view-menu__icon" viewBox="0 0 16 16" aria-hidden>
    {children}
  </svg>
);

/** One of a scene's sliders, as `SceneParamMenu` and `SceneResponseMenu`
 * draw theirs: its name, the mark where the scene's own value is, and the
 * value. */
const SceneSlider = ({
  name,
  at,
  own,
  icon,
}: {
  name: string;
  at: number;
  /** Where the scene's own value stands along it. */
  own: number;
  icon: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <div className="graph-view-menu__slider graph-view-menu__slider--timing">
      <Glyph>{icon}</Glyph>
      <span>{name}</span>
      <span className="graph-view-menu__track">
        <i
          className="graph-view-menu__snap graph-view-menu__snap--own"
          style={{ '--snap-frac': own } as CSSProperties}
        />
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(at * 100)}
          readOnly
          style={rangeFill(at, 0, 1)}
        />
      </span>
      <span className="graph-view-menu__value">
        {t('graph.scene.percent', { percent: String(Math.round(at * 100)) })}
      </span>
    </div>
  );
};

const KNOBS = (
  <>
    <path d="M2.5 5h11" />
    <path d="M2.5 11h11" />
    <circle cx="6" cy="5" r="1.8" />
    <circle cx="10.5" cy="11" r="1.8" />
  </>
);
const RISING = <path d="M3 13.5v-3M6.3 13.5V8M9.7 13.5v-8M13 13.5v-11" />;
const FLOOR = <path d="M1.5 9.5h13M3 9.5l2.5-6 2.5 6M9.5 9.5L11 6l1.5 3.5" />;

/** A scene's panel: its controls and colours out, the rest of its groups by
 * name. */
export const SceneLookPanel = ({
  glow,
  palette,
}: {
  /** Where its Glow stands, 0 to 1. */
  glow: number;
  palette: IScenePaletteValue;
}) => {
  const { t } = useTranslation();
  const folded: readonly TranslationKey[] = [
    'studio.settings.ambient',
    'graph.sceneTint.label',
  ];
  return (
    <div className="graph-view-menu__list scene-look-menu" role="menu">
      <Group
        title={t('studio.settings.controls')}
        isOpen
        isFirst
        onToggle={nothing}
      >
        <SceneSlider name={t('look.glow')} at={glow} own={0.4} icon={KNOBS} />
        <SceneSlider
          name={t('studio.animation.speed')}
          at={0.5}
          own={0.5}
          icon={KNOBS}
        />
      </Group>
      <Group title={t('studioPalette.group')} isOpen onToggle={nothing}>
        <div className="graph-view-menu__own">
          <StudioPalette
            label={t('look.gradients')}
            value={palette}
            disabled={false}
            canReset={false}
            resetsTo={t('graph.scene.ownControlsHint')}
            onChange={nothing}
            onCommit={nothing}
            onReset={nothing}
          />
        </div>
      </Group>
      <Group title={t('studio.settings.response')} isOpen onToggle={nothing}>
        <SceneSlider
          name={t('studio.settings.sensitivity')}
          at={0.62}
          own={0.5}
          icon={RISING}
        />
        <SceneSlider
          name={t('studio.settings.threshold')}
          at={0.08}
          own={0.08}
          icon={FLOOR}
        />
      </Group>
      {folded.map((title) => (
        <Group key={title} title={t(title)} isOpen={false} onToggle={nothing}>
          {null}
        </Group>
      ))}
    </div>
  );
};

/** A style's editor on `look`, as it stands over the graph's corner. */
export const LookEditorPanel = ({ look }: { look: ICustomLook }) => {
  const { t } = useTranslation();
  const windowStops = lookStopsFromColours(
    seedLookColours(useWindowColours(), look.style, look.palette),
  );
  const { tuning } = look;
  const hint = PALETTE_CHOICES.find(({ value }) => value === look.palette);
  return (
    <div className="look-designer" role="dialog">
      <div className="look-designer__header">
        <h2>{t('look.edit')}</h2>
        <DialogClose
          className="look-designer__close"
          label={t('look.close')}
          hint={t('look.closeHint')}
          onClose={nothing}
        />
      </div>
      <p className="look-designer__pick">{t('look.pickForm')}</p>
      <div className="look-designer__body">
        <div className="look-designer__row">
          <span className="look-designer__caption">
            <span>{t('look.colourBy')}</span>
          </span>
          <div className="look-designer__choice look-designer__choice--wrap">
            {PALETTE_CHOICES.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                className={`look-designer__pill${value === look.palette ? ' is-on' : ''}`}
              >
                {t(label)}
              </button>
            ))}
          </div>
          <span className="look-designer__hint">{hint && t(hint.hint)}</span>
        </div>
        <div className="look-designer__row look-designer__row--colours">
          <span className="look-designer__caption">
            <span>{t('look.colours')}</span>
          </span>
          <LookGradientChips
            windowStops={windowStops}
            stops={look.stops}
            onFollowWindow={nothing}
            onPick={nothing}
          />
          <LookGradientBar
            stops={look.stops ?? windowStops}
            axis="frequency"
            onChange={nothing}
          />
          <span className="look-designer__hint">
            {t(look.stops ? 'look.gradientHint' : 'look.coloursFollowWindow')}
          </span>
        </div>
        <SettingRow
          id="picture-look-columns"
          label={t('look.pieces')}
          value={String(tuning.columns)}
        >
          <SettingSlider
            id="picture-look-columns"
            min={MIN_GRAPH_COLUMNS}
            max={MAX_GRAPH_COLUMNS}
            value={tuning.columns}
            onChange={nothing}
          />
        </SettingRow>
        <SettingRow
          id="picture-look-gap"
          label={t('look.gap')}
          value={`${Math.round(tuning.gap * 100)}%`}
        >
          <SettingSlider
            id="picture-look-gap"
            min={MIN_BAR_GAP}
            max={MAX_BAR_GAP}
            step={0.05}
            value={tuning.gap}
            onChange={nothing}
          />
        </SettingRow>
        <SettingRow
          id="picture-look-release"
          label={t('look.release')}
          value={`${tuning.releaseMs} ms`}
          hint={t('look.releaseHint')}
        >
          <SettingSlider
            id="picture-look-release"
            min={MIN_RELEASE_MS}
            max={MAX_RELEASE_MS}
            value={tuning.releaseMs}
            onChange={nothing}
          />
        </SettingRow>
      </div>
      <div className="look-designer__footer">
        <div className="look-designer__tools">
          <button
            type="button"
            className="look-designer__icon"
            data-tour="restore"
            disabled={!look.stops}
            aria-label={t('look.restore')}
          >
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2v3h3" />
            </svg>
          </button>
          <button
            type="button"
            className="look-designer__icon"
            aria-label={t('look.export')}
          >
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M8 10V2M5 5l3-3 3 3M3 11v2a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2" />
            </svg>
          </button>
          <span className="look-designer__icon">
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M8 2v8M5 7l3 3 3-3M3 11v2a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2" />
            </svg>
          </span>
        </div>
        <div className="look-designer__commit">
          <button
            type="button"
            className="button small subtle look-designer__copy"
            data-tour="copy"
          >
            <svg viewBox="0 0 16 16" fill="none" aria-hidden>
              <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
              <path d="M10.5 3.5v-.5a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" />
            </svg>
            <span className="look-designer__word">{t('look.saveCopy')}</span>
          </button>
          <button type="button" className="button small look-designer__save">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden>
              <path d="M3.5 8.5l3 3 6-7" />
            </svg>
            {t('look.save')}
          </button>
        </div>
      </div>
    </div>
  );
};
