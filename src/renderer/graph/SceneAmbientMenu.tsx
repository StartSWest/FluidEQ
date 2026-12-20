/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId, type CSSProperties } from 'react';
import type { IAmbientParam } from 'common/sceneAmbient';
import { useTranslation } from '../utils/I18nContext';
import rangeFill from '../utils/rangeFill';
import {
  clearListenerAmbient,
  setListenerAmbient,
  useListenerAmbient,
  useOwnAmbient,
} from '../utils/sceneAmbientStore';
import { isAmbientMode, useWindowTintMode } from '../utils/sceneTintStore';
import { Icon } from './GraphViewMenuFrame';

/** How near the scene's own value the thumb falls onto it, as the menu's others. */
const OWN_SNAP_REACH = 0.03;

function AmbientSlider({
  lookId,
  param,
  chosen,
  isShown,
}: {
  lookId: string;
  param: IAmbientParam;
  chosen: number | undefined;
  isShown: boolean;
}) {
  const { t, locale } = useTranslation();
  const id = useId();
  const value = chosen ?? param.value;
  const percent = Math.round(value * 100);
  const readout = t('graph.scene.percent', { percent: String(percent) });
  return (
    <label
      className={`graph-view-menu__slider graph-view-menu__slider--timing${
        isShown ? '' : ' is-disabled'
      }`}
      htmlFor={id}
      title={t(
        isShown ? 'studio.settings.ambientLead' : 'studio.settings.ambientOff',
      )}
    >
      {/* A spark over the window it flies round. */}
      <Icon>
        <path d="M2.5 3h11v10h-11z" />
        <path d="M8 5.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
      </Icon>
      <span>{param.names[locale] ?? param.names.en}</span>
      <span className="graph-view-menu__track">
        <i
          className="graph-view-menu__snap graph-view-menu__snap--own"
          style={{ '--snap-frac': param.value } as CSSProperties}
          aria-hidden
        />
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={1}
          value={percent}
          style={rangeFill(value, 0, 1)}
          aria-valuetext={readout}
          disabled={!isShown}
          onChange={(event) => {
            const next = Number(event.target.value) / 100;
            setListenerAmbient(
              lookId,
              param.id,
              Math.abs(next - param.value) <= OWN_SNAP_REACH
                ? param.value
                : next,
              param.value,
            );
          }}
        />
      </span>
      <span className="graph-view-menu__value">{readout}</span>
    </label>
  );
}

/**
 * The scene's elements in the window round it (`sceneAmbient.ts`), in the
 * View menu: how many cross it and how much they show, over what its author
 * set. They are drawn only while the window's colours are on Ambient, so
 * with any other they wait, and say which brings them.
 */
export default function SceneAmbientMenu({ lookId }: { lookId: string }) {
  const { t } = useTranslation();
  const own = useOwnAmbient(lookId);
  const chosen = useListenerAmbient(lookId);
  const isShown = isAmbientMode(useWindowTintMode());
  return (
    <>
      {own.map((param) => (
        <AmbientSlider
          key={param.id}
          lookId={lookId}
          param={param}
          chosen={chosen?.[param.id]}
          isShown={isShown}
        />
      ))}
      <button
        type="button"
        role="menuitem"
        disabled={chosen === undefined}
        title={t('graph.scene.ownControlsHint')}
        onClick={() => clearListenerAmbient(lookId)}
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
