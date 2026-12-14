/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId, type CSSProperties, type FocusEvent, type Ref } from 'react';
import Chevron from '../../icons/Chevron';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import { KNOB_DESIGNS, type TKnobDesign } from '../../utils/knobDesign';
import { SLIDER_HANDLES, type TSliderHandle } from '../../utils/sliderHandle';
import { SLIDER_PANES, type TSliderPane } from '../../utils/sliderPane';
import { SLIDER_SIZES, type TSliderSize } from '../../utils/sliderSize';
import ControlsSample from './ControlsSample';
import KnobArt from './KnobArt';
import SliderArt from './SliderArt';
import {
  SLIDER_PANE_NAMES,
  SLIDER_SIZE_NAMES,
  controlName,
} from './controlNames';
import type { IControlsHold } from './controlsHold';
import '../../styles/ControlsPicker.scss';

/** What each size's key reads: the letters a label on clothes would. */
const SIZE_LETTERS: Readonly<Record<TSliderSize, string>> = {
  s: 'S',
  m: 'M',
  l: 'L',
  xl: 'XL',
};

/** A look reached for, and not worn yet. */
export type TControlsTrying =
  { kind: 'slider'; look: TSliderHandle } | { kind: 'knob'; look: TKnobDesign };

/** The Store's handles and knobs the account has, by the choice each is worn under. */
export interface IStoreControls {
  sliders: readonly TSliderHandle[];
  knobs: readonly TKnobDesign[];
}

const NO_STORE: IStoreControls = { sliders: [], knobs: [] };

interface IControlsPickerFaceProps {
  /** What the window wears. */
  handle: TSliderHandle;
  design: TKnobDesign;
  /** How large the sliders' handles are drawn. */
  size: TSliderSize;
  /**
   * Whose pane the sliders stand in, where the account has a Store slider
   * that brings one; unset, the row is not drawn.
   */
  pane?: {
    chosen: TSliderPane;
    /** Whether the handle worn now brings a pane to choose. */
    worn: boolean;
  };
  /** The Store's handles and knobs the account has. */
  store?: IStoreControls;
  trying?: TControlsTrying;
  /** Whether the sample moves. */
  isLive: boolean;
  hold?: IControlsHold;
  backRef?: Ref<HTMLButtonElement>;
  onBack?: () => void;
  onSlider?: (look: TSliderHandle) => void;
  onKnob?: (look: TKnobDesign) => void;
  onSize?: (size: TSliderSize) => void;
  onPane?: (pane: TSliderPane) => void;
  onTry?: (trying: TControlsTrying) => void;
  onEnter?: () => void;
  onLeave?: () => void;
  onBlur?: (event: FocusEvent<HTMLDivElement>) => void;
  /** Opens the Store at its knobs and sliders, where a window can open it. */
  onStore?: () => void;
}

interface ITilesProps<T extends string> {
  labelId: string;
  /** Which group of looks, for the walks and figures that point at one. */
  group: 'sliders' | 'knobs' | 'store-sliders' | 'store-knobs';
  looks: readonly T[];
  worn: T;
  kind: 'slider' | 'knob';
  onPick?: (look: T) => void;
  onTry?: (trying: TControlsTrying) => void;
}

/** One grid of looks, each a live tile: reached for, it is tried; pressed, it is worn. */
function Tiles<T extends TSliderHandle | TKnobDesign>({
  labelId,
  group,
  looks,
  worn,
  kind,
  onPick,
  onTry,
}: ITilesProps<T>) {
  const { t, locale } = useTranslation();
  const tryOn = (look: T) =>
    onTry?.(
      kind === 'slider'
        ? { kind, look: look as TSliderHandle }
        : { kind, look: look as TKnobDesign },
    );
  return (
    <div
      className="controls-picker__grid"
      role="group"
      aria-labelledby={labelId}
      data-group={group}
    >
      {looks.map((look) => (
        <button
          type="button"
          key={look}
          role="menuitemradio"
          aria-checked={look === worn}
          aria-label={controlName(look, t, locale)}
          className={`controls-tile${look === worn ? ' is-on' : ''}`}
          onClick={() => onPick?.(look)}
          onPointerEnter={() => tryOn(look)}
          onFocus={() => tryOn(look)}
        >
          <span className="controls-tile__pane">
            {kind === 'slider' ? (
              <SliderArt handle={look as TSliderHandle} at={0.5} />
            ) : (
              <KnobArt design={look as TKnobDesign} progress={66} />
            )}
          </span>
        </button>
      ))}
    </div>
  );
}

/**
 * How the Controls picker looks, told what is worn and what is reached for:
 * the menus' picker keeps both (`ControlsPicker`), and What's New and Help
 * draw it on looks of their own, never the listener's.
 *
 * The app's own handles and knob first, as they always were; under each,
 * the ones from the Store the account has (Ivan, 2026-12-12: "also sliders
 * and knobs we need them on store", "the basic ones stay"), and at the foot
 * a quiet way to the Store's knobs and sliders.
 */
export default function ControlsPickerFace({
  handle,
  design,
  size,
  pane,
  store = NO_STORE,
  trying,
  isLive,
  hold,
  backRef,
  onBack,
  onSlider,
  onKnob,
  onSize,
  onPane,
  onTry,
  onEnter,
  onLeave,
  onBlur,
  onStore,
}: IControlsPickerFaceProps) {
  const { t, locale } = useTranslation();
  const slidersLabel = useId();
  const storeSlidersLabel = useId();
  const sizeLabel = useId();
  const paneLabel = useId();
  const knobsLabel = useId();
  const storeKnobsLabel = useId();

  // What the head names: the tile reached for, else what is worn.
  let now = `${controlName(handle, t, locale)} · ${controlName(design, t, locale)}`;
  if (trying) {
    now = controlName(trying.look, t, locale);
  }

  return (
    <div
      className="controls-picker"
      data-size={size}
      style={
        hold &&
        ({
          '--controls-hold-width': `${hold.width}px`,
          '--controls-hold-height': `${hold.height}px`,
        } as CSSProperties)
      }
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onFocus={onEnter}
      onBlur={onBlur}
    >
      <div className="controls-picker__head">
        <button
          ref={backRef}
          type="button"
          role="menuitem"
          className="controls-picker__back"
          aria-label={t('controls.back')}
          title={t('controls.back')}
          onClick={onBack}
        >
          <Chevron />
        </button>
        <span className="controls-picker__title">{t('controls.title')}</span>
        <span className="controls-picker__now">{now}</span>
      </div>
      <ControlsSample
        slider={trying?.kind === 'slider' ? trying.look : handle}
        knob={trying?.kind === 'knob' ? trying.look : design}
        isLive={isLive}
      />
      <span id={slidersLabel} className="controls-picker__label">
        {t('eq.sliders')}
      </span>
      <Tiles
        labelId={slidersLabel}
        group="sliders"
        looks={SLIDER_HANDLES}
        worn={handle}
        kind="slider"
        onPick={onSlider}
        onTry={onTry}
      />
      {store.sliders.length > 0 && (
        <>
          <span
            id={storeSlidersLabel}
            className="controls-picker__label controls-picker__label--store"
          >
            {t('controls.fromStore')}
          </span>
          <Tiles
            labelId={storeSlidersLabel}
            group="store-sliders"
            looks={store.sliders}
            worn={handle}
            kind="slider"
            onPick={onSlider}
            onTry={onTry}
          />
        </>
      )}
      {/* The handles' size, under the handles it sizes: every picture above
          is drawn at the window's own, so the choice shows as it is made. */}
      <div className="controls-picker__size">
        <span id={sizeLabel} className="controls-picker__size-label">
          {t('controls.size')}
        </span>
        <span
          className="controls-picker__size-keys"
          role="group"
          aria-labelledby={sizeLabel}
        >
          {SLIDER_SIZES.map((option) => (
            <button
              type="button"
              key={option}
              role="menuitemradio"
              aria-checked={option === size}
              aria-label={t(SLIDER_SIZE_NAMES[option])}
              title={t(SLIDER_SIZE_NAMES[option])}
              className={`controls-picker__size-key${option === size ? ' is-on' : ''}`}
              onClick={() => onSize?.(option)}
            >
              {SIZE_LETTERS[option]}
            </button>
          ))}
        </span>
      </div>
      {/* The pane a Store slider brings, or the app's own (Ivan,
          2026-12-13: "user can choose if to use its texture or the app
          one"): drawn while the account has one that brings it, so it does
          not come and go as the tiles above are tried. A handle that brings
          none leaves the two keys standing, quiet, and says why. */}
      {pane && (
        <div className="controls-picker__pane">
          <span id={paneLabel} className="controls-picker__size-label">
            {t('controls.pane')}
          </span>
          <span
            className="controls-picker__pane-keys"
            role="group"
            aria-labelledby={paneLabel}
            title={pane.worn ? undefined : t('controls.pane.none')}
          >
            {SLIDER_PANES.map((option) => (
              <button
                type="button"
                key={option}
                role="menuitemradio"
                aria-checked={pane.worn && option === pane.chosen}
                aria-disabled={!pane.worn}
                className={`controls-picker__pane-key${
                  pane.worn && option === pane.chosen ? ' is-on' : ''
                }`}
                onClick={() => {
                  if (pane.worn) {
                    onPane?.(option);
                  }
                }}
              >
                {t(SLIDER_PANE_NAMES[option])}
              </button>
            ))}
          </span>
        </div>
      )}
      <span id={knobsLabel} className="controls-picker__label">
        {t('controls.knobs')}
      </span>
      <Tiles
        labelId={knobsLabel}
        group="knobs"
        looks={KNOB_DESIGNS}
        worn={design}
        kind="knob"
        onPick={onKnob}
        onTry={onTry}
      />
      {store.knobs.length > 0 && (
        <>
          <span
            id={storeKnobsLabel}
            className="controls-picker__label controls-picker__label--store"
          >
            {t('controls.fromStore')}
          </span>
          <Tiles
            labelId={storeKnobsLabel}
            group="store-knobs"
            looks={store.knobs}
            worn={design}
            kind="knob"
            onPick={onKnob}
            onTry={onTry}
          />
        </>
      )}
      <p className="controls-picker__note">{t('controls.note')}</p>
      {onStore && (
        <button
          type="button"
          role="menuitem"
          className="button small subtle controls-picker__store"
          onClick={onStore}
        >
          <MenuIcon name="store" />
          {t('controls.store')}
        </button>
      )}
    </div>
  );
}
