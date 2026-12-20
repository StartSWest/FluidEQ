/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { type CSSProperties, type ReactNode, useId } from 'react';
import type { TranslationKey } from 'common/i18n';
import { NEUTRAL_RESPONSE, type ISceneResponse } from 'common/sceneResponse';
import { useTranslation } from '../utils/I18nContext';
import {
  RESPONSE_SLIDER_STEPS,
  responseFromPosition,
  responseToPosition,
} from '../utils/responseSlider';
import {
  clearListenerResponse,
  LISTENER_RESPONSE_KEYS,
  setListenerResponse,
  type TListenerResponseKey,
  useListenerResponse,
  useOwnResponse,
} from '../utils/sceneResponseStore';
import rangeFill from '../utils/rangeFill';

interface ISceneResponseMenuProps {
  /** The Plus visualizer on the graph. */
  lookId: string;
}

const TEXT: Record<
  TListenerResponseKey,
  { label: TranslationKey; hint: TranslationKey }
> = {
  sensitivity: {
    label: 'studio.settings.sensitivity',
    hint: 'studio.settings.sensitivityHint',
  },
  threshold: {
    label: 'studio.settings.threshold',
    hint: 'studio.settings.thresholdHint',
  },
  attack: { label: 'graph.scene.attack', hint: 'graph.scene.attackHint' },
  release: { label: 'graph.scene.release', hint: 'graph.scene.releaseHint' },
};

/**
 * How near the visualizer's own value, along the track, the thumb falls onto
 * it. The way back to how the scene was made to move should not take a
 * steady hand on an 86px slider, and a value let go there is forgotten
 * rather than kept as a copy.
 */
const OWN_SNAP_REACH = 0.03;

const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="graph-view-menu__icon" viewBox="0 0 16 16" aria-hidden>
    {children}
  </svg>
);

const ICONS: Record<TListenerResponseKey, ReactNode> = {
  // Taller and taller: how strongly it reacts.
  sensitivity: <path d="M3 13.5v-3M6.3 13.5V8M9.7 13.5v-8M13 13.5v-11" />,
  // A level nothing under which is heard.
  threshold: <path d="M1.5 9.5h13M3 9.5l2.5-6 2.5 6M9.5 9.5L11 6l1.5 3.5" />,
  // A quick rise, then held.
  attack: <path d="M1.5 12.5h3l3.2-9h6.8" />,
  // Held, then a long fall.
  release: <path d="M1.5 3.5h5.5c2.5 0 4.5 9 7.5 9" />,
};

function TimingSlider({
  lookId,
  field,
  own,
  chosen,
}: {
  lookId: string;
  field: TListenerResponseKey;
  own: ISceneResponse | undefined;
  chosen: number | undefined;
}) {
  const { t } = useTranslation();
  const id = useId();
  const ownValue = own?.[field] ?? NEUTRAL_RESPONSE[field];
  const value = chosen ?? ownValue;
  const ownPosition = responseToPosition(field, ownValue);
  const readout =
    field === 'sensitivity' || field === 'threshold'
      ? t('graph.scene.percent', { percent: String(Math.round(value * 100)) })
      : t('graph.scene.ms', { ms: String(value) });
  // Until the scene has loaded its own timing is unknown, and a slider moved
  // before then would be measured against nothing.
  const disabled = own === undefined;
  return (
    <label
      className={`graph-view-menu__slider graph-view-menu__slider--timing${
        disabled ? ' is-disabled' : ''
      }`}
      htmlFor={id}
      title={t(TEXT[field].hint)}
    >
      <Icon>{ICONS[field]}</Icon>
      <span>{t(TEXT[field].label)}</span>
      <span className="graph-view-menu__track">
        {/* Where the visualizer's own value sits, so the way back is seen. */}
        <i
          className="graph-view-menu__snap graph-view-menu__snap--own"
          style={{ '--snap-frac': ownPosition } as CSSProperties}
          aria-hidden
        />
        <input
          id={id}
          type="range"
          min={0}
          max={RESPONSE_SLIDER_STEPS}
          step={1}
          value={Math.round(
            responseToPosition(field, value) * RESPONSE_SLIDER_STEPS,
          )}
          style={rangeFill(responseToPosition(field, value), 0, 1)}
          aria-valuetext={readout}
          disabled={disabled}
          onChange={(event) => {
            const position = Number(event.target.value) / RESPONSE_SLIDER_STEPS;
            const next =
              Math.abs(position - ownPosition) <= OWN_SNAP_REACH
                ? ownValue
                : responseFromPosition(field, position);
            setListenerResponse(lookId, field, next, ownValue);
          }}
        />
      </span>
      <span className="graph-view-menu__value">{readout}</span>
    </label>
  );
}

/**
 * How the Plus visualizer on the graph answers the music, in the View menu:
 * starting from what the visualizer came with, set to anything
 * the listener likes, and kept for that visualizer. Drawn into the menu only
 * while a scene is on the graph; the menu stays open while they are dragged,
 * as its other sliders do, so the picture is the readout.
 */
export default function SceneResponseMenu({ lookId }: ISceneResponseMenuProps) {
  const { t } = useTranslation();
  const own = useOwnResponse(lookId);
  const chosen = useListenerResponse(lookId);
  return (
    <>
      {LISTENER_RESPONSE_KEYS.map((field) => (
        <TimingSlider
          key={field}
          lookId={lookId}
          field={field}
          own={own}
          chosen={chosen?.[field]}
        />
      ))}
      <button
        type="button"
        role="menuitem"
        disabled={chosen === undefined}
        title={t('graph.scene.ownControlsHint')}
        onClick={() => clearListenerResponse(lookId)}
      >
        <Icon>
          <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9" />
          <path d="M2.2 2.4v3.4h3.4" />
        </Icon>
        <span>{t('graph.scene.ownControls')}</span>
      </button>
    </>
  );
}
