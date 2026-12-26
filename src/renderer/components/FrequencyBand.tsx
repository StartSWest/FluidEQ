/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { ErrorDescription } from 'common/errors';
import {
  IFilter,
  isBandEnabled,
  MAX_GAIN,
  MIN_GAIN,
  NO_GAIN_FILTER_TYPES,
  type TBandChannel,
} from 'common/constants';
import { EAR_LETTER_KEYS, EAR_NAME_KEYS } from 'renderer/eq/earNames';
import IconButton, { IconName } from 'renderer/widgets/IconButton';
import {
  ForwardedRef,
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import useCtrlWheel from 'renderer/widgets/useCtrlWheel';
import { useLatestCall } from 'renderer/utils/utils';
import frequencyText from 'renderer/utils/frequencyText';
import { useTranslation } from 'renderer/utils/I18nContext';
import { removeEqualizerSlider, setGain } from '../utils/equalizerApi';
import { requestBandMenu } from './BandMenu';
import { FilterActionEnum, useFluidEqShell } from '../utils/FluidEqContext';
import Slider from './Slider';
import type { IBandColor } from '../utils/bandColors';
import '../styles/FrequencyBand.scss';
import '../styles/EqChannels.scss';

type TGainAction = { kind: 'set'; value: number } | { kind: 'reset' };

/** What a selecting press or key says: Ctrl (or Cmd) adds or takes away. */
export interface IBandSelectEvent {
  ctrlKey: boolean;
  metaKey: boolean;
}

/** How much of a band's own chrome fits: the row gets denser as it fills. */
export type TBandDensity = 'full' | 'compact' | 'dense';

interface IFrequencyBandProps {
  filter: IFilter;
  isMinSliderCount: boolean;
  density?: TBandDensity;
  flatLayout?: boolean;
  isSelected?: boolean;
  isHovered?: boolean;
  /** The one ear it plays on; absent for both. */
  ear?: TBandChannel;
  // Both told the band's id, so the row can hand every band the same two
  // callbacks and a band whose props have not changed does not draw again.
  onSelect?: (filterId: string, event: IBandSelectEvent) => void;
  /** A Ctrl+scroll notch over the band: 1 sharper, -1 wider. */
  onQualityWheel?: (filterId: string, direction: 1 | -1) => void;
  onHover?: (filterId: string, isHovered: boolean) => void;
  colorProgress?: number;
  onGainChange?: (filterId: string, newValue: number) => Promise<void>;
  /** A drag's step in the store alone, before the engine has it. */
  onGainPreview?: (filterId: string, newValue: number) => void;
  /** Its frequency back to the band layout's (`bandLayoutDefaults.ts`). */
  onResetFrequency?: (filterId: string) => void;
  /**
   * Its gain back to 0 dB (Ctrl+click on the slider), for a row whose bands
   * are not Your EQ's: a preset's curve being edited. Without it the reset
   * goes to Your EQ's band of this id.
   */
  onGainReset?: (filterId: string) => void;
  /** One colour for the band's slider instead of its place on the spectrum. */
  ink?: IBandColor;
  /**
   * More controls inside the column, where a theme's device drew them
   * (`EqDeviceBand`): in it, so that the column's own gestures, its menu
   * among them, hold over them too. The same element while nothing in it
   * changes, or the band draws again at every step of a drag (`memo`).
   */
  tools?: ReactNode;
  /** Its slider is taken hold of wherever it is pressed (`RangeInput`). */
  isRolled?: boolean;
}

const FrequencyBand = forwardRef(
  (
    {
      filter,
      isMinSliderCount,
      density = 'full',
      flatLayout = false,
      isSelected = false,
      isHovered = false,
      ear,
      onSelect,
      onHover,
      colorProgress = 0,
      onGainChange,
      onGainPreview,
      onResetFrequency,
      onQualityWheel,
      onGainReset,
      ink,
      tools,
      isRolled = false,
    }: IFrequencyBandProps,
    ref: ForwardedRef<HTMLDivElement>,
  ) => {
    const { t } = useTranslation();
    const { setGlobalError, dispatchFilter } = useFluidEqShell();
    const [isLoading, setIsLoading] = useState(false);
    const isRemoveDisabled = useMemo(
      () => isMinSliderCount || isLoading,
      [isLoading, isMinSliderCount],
    );
    /**
     * Whether the bin is armed, i.e. the next press on it actually deletes.
     *
     * Disarmed by the pointer leaving the band as well as by Escape, and that
     * is not tidiness: the bin only exists while the band is hovered, so an
     * armed one left behind would be invisible until the pointer came back —
     * and the press that brought it back would be the second press.
     */
    const [isDeleteArmed, setIsDeleteArmed] = useState(false);

    // Escape as well, for the keyboard: the pointer leaving is no help to
    // somebody who tabbed here, and an armed control they cannot stand down is
    // worse than one that never asked.
    useEffect(() => {
      if (!isDeleteArmed) {
        return undefined;
      }
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setIsDeleteArmed(false);
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [isDeleteArmed]);
    // *** Define functions for updating filter values and obtain throttled versions of them  ***
    const normalSetGain = useCallback(
      async (action: TGainAction) => {
        const newValue = action.kind === 'reset' ? 0 : action.value;
        /*
      Always dispatch first so that we don't see jitter in the sliders.
      This is because dispatch will trigger the ui rerender and ensure user inputs do not get
      out of order. This means that the backend will be "behind" what the frontend shows, but
      thats okay. In case of a backend error, we will rollback to the last backend snapshot.
      Consider the following case where the user increases the gain twice when we setGain first.
      On the first increase input, slider updates but we are stuck on setGain.
      On the second increase input, slider updates and the 2nd setGain is delayed by this hook.
      Then first setGain finishes and we dispatch. This results in the jitter.
      2nd setGain finishes and we dispatch again. Another jitter occurs.
      Note that the final UI state is correct, but the ui changes are strange.
    */
        if (action.kind === 'set' && onGainChange) {
          await onGainChange(filter.id, newValue);
          return;
        }
        dispatchFilter({
          type: FilterActionEnum.GAIN,
          id: filter.id,
          newValue,
        });
        await setGain(filter.id, newValue);
      },
      [dispatchFilter, filter.id, onGainChange],
    );

    // How often a drag reaches the engine: as often as the engine takes a
    // write — one in flight, the newest position waiting behind it — and a
    // reset in the same line, so a drag value still waiting can never land
    // after the reset and put the old gain back. The thumb follows the pointer
    // on every event (see RangeInput), and the graph on every step
    // (`onGainPreview` below). It was twenty times a second on a timer, which
    // also held the last position back a twentieth of a second after the
    // hand stopped; ten a second was audible as steps with music playing.
    const throttleSetGain = useLatestCall(normalSetGain);

    // *** Define handlers for handling changes in gain, frequency, quality and filter type ***
    //
    // Every step of a drag reaches the store at once where the row takes
    // previews — `onGainPreview`, the store and the graph, nothing written —
    // and the engine through `throttleSetGain`. Through the queue alone the
    // store moved at the engine's pace rather than the hand's.
    const handleGainSubmit = useCallback(
      async (newValue: number) => {
        onGainPreview?.(filter.id, newValue);
        try {
          await throttleSetGain({ kind: 'set', value: newValue });
        } catch (e) {
          setGlobalError(e as ErrorDescription);
        }
      },
      [filter.id, onGainPreview, setGlobalError, throttleSetGain],
    );

    const isGainDisabled = useMemo(
      () =>
        NO_GAIN_FILTER_TYPES.some((filterType) => filterType === filter.type),
      [filter.type],
    );

    const resetGain = async () => {
      if (onGainReset) {
        onGainReset(filter.id);
        return;
      }
      try {
        await throttleSetGain({ kind: 'reset' });
      } catch (error) {
        setGlobalError(error as ErrorDescription);
      }
    };

    const onRemoveEqualizerSlider = async () => {
      if (isRemoveDisabled) {
        return;
      }

      setIsLoading(true);
      try {
        await removeEqualizerSlider(filter.id);
        dispatchFilter({ type: FilterActionEnum.REMOVE, id: filter.id });
      } catch (e) {
        setGlobalError(e as ErrorDescription);
      }
      setIsLoading(false);
    };

    // Only the fallback: MainContent.scss sets --range-length per density and
    // per window size, which is what actually drives the track length.
    const sliderHeight = '132px';

    // The column, for its Ctrl+scroll, and the row's ref to it as well.
    const column = useRef<HTMLDivElement | null>(null);
    const attachColumn = useCallback(
      (node: HTMLDivElement | null) => {
        column.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );
    // Ctrl+scroll anywhere on the column tunes the band's Q, as it does on
    // its handle in the graph (Ivan, 2026-11-17); a plain scroll still moves
    // the gain (`RangeInput`).
    useCtrlWheel(column, (direction) => {
      if (!onQualityWheel) {
        return false;
      }
      onQualityWheel(filter.id, direction);
      return true;
    });

    return (
      <div
        ref={attachColumn}
        className={`col bandWrapper bandWrapper--${density}${isSelected ? ' is-selected' : ''}${isHovered ? ' is-hovered' : ''}${isBandEnabled(filter) ? '' : ' is-off'}`}
        data-filter-id={filter.id}
        // Focusable by a press anywhere on the column, not only on its
        // slider: a band with the keyboard is what the band popover opens on
        // while Shift is held (`EqBandPopovers`). Never a Tab stop.
        tabIndex={-1}
        // What its slider's lit core answers to (`BandLevels`).
        data-frequency={filter.frequency}
        // Its place along the row, while the row shares the graph's width out
        // between the bands, is the row's to write (`applyBandPlacement` in
        // MainContent.tsx), so a window being resized renders no band.
        onPointerDownCapture={(event) => {
          const { target } = event;
          if (
            event.button !== 0 ||
            (!event.ctrlKey && !event.metaKey) ||
            !(target instanceof HTMLInputElement) ||
            target.type !== 'range' ||
            target.disabled ||
            isGainDisabled
          ) {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          resetGain();
        }}
        // Select before the browser starts a slider drag so any interaction
        // with this band's controls updates the selected-band editor.
        onPointerDown={(event) => {
          event.stopPropagation();
          onSelect?.(filter.id, event);
        }}
        // The same menu the band's handle on the graph opens.
        onContextMenu={(event) => {
          event.preventDefault();
          requestBandMenu(filter.id, event.clientX, event.clientY);
        }}
        onMouseEnter={() => onHover?.(filter.id, true)}
        onMouseLeave={() => {
          onHover?.(filter.id, false);
          setIsDeleteArmed(false);
        }}
      >
        {ear && (
          <span className="band-ear" title={t(EAR_NAME_KEYS[ear])}>
            {t(EAR_LETTER_KEYS[ear])}
          </span>
        )}
        {!flatLayout && (
          <div className={`removeFilterRow${isDeleteArmed ? ' is-armed' : ''}`}>
            <IconButton
              // Still the bin, deliberately. A tick here would be a different
              // target under a pointer that is already over the button, and the
              // armed state is carried by the button filling in solid rather
              // than by a colour alone.
              icon={IconName.TRASH}
              tabIndex={-1}
              className={`removeFilter${isDeleteArmed ? ' is-armed' : ''}`}
              ariaLabel={isDeleteArmed ? 'eq.delete.armedAria' : undefined}
              // Arms rather than deletes. This bin sits a few pixels above the
              // band's own slider, appears on hover, and takes with it a tuning
              // that nothing in this app can put back.
              handleClick={() => {
                if (isDeleteArmed) {
                  setIsDeleteArmed(false);
                  onRemoveEqualizerSlider();
                  return;
                }
                setIsDeleteArmed(true);
              }}
              isDisabled={isRemoveDisabled}
            />
            {/* The way out, beside the armed bin. It appears only while the bin
                is armed, so the band carries one control at rest and the pair
                is allowed to reach a little past the band's own width — the
                neighbours' bins are invisible until they are hovered, so there
                is nothing there to collide with. */}
            {isDeleteArmed && (
              <IconButton
                icon={IconName.CANCEL}
                tabIndex={-1}
                className="removeFilterKeep"
                ariaLabel="eq.delete.keepAria"
                handleClick={() => setIsDeleteArmed(false)}
                isDisabled={false}
              />
            )}
          </div>
        )}
        {/* ONE SHAPE AT EVERY BAND COUNT.

            This used to render three different bands. At six it carried a type
            dropdown, a frequency number input, a gain input inside the slider
            and a quality input; at fifteen the two number inputs went; at
            thirty-one the dropdown went too. Four stacked controls against two,
            so the strip's height changed with the band count — and because the
            editor is content-sized, choosing 15 bands instead of 10 moved the
            whole panel and the graph underneath it. Picking a band count is a
            question about frequency resolution, and answering it should not
            rearrange the page.

            The narrowest form is the one kept, because it is the only one that
            fits at thirty-one and because everything the others added is
            already below: the Selected band editor gives type, frequency, gain
            and Q for whichever band is chosen, at every count, with more room
            than a column an eighth of the panel wide ever had. Inline copies of
            those controls were a second way to do the same thing that existed
            only when there was space for it. */}
        <div className="col band">
          <button
            type="button"
            className="band-frequency-caption"
            tabIndex={-1}
            aria-label={t('eq.band.edit', { frequency: filter.frequency })}
            title={onResetFrequency ? t('eq.band.frequencyReset') : undefined}
            // Ctrl+click on the frequency puts it back where the band layout
            // had it (Ivan, 2026-11-16), and so does a double-click, as on
            // every dial. Kept from the band's own press, where Ctrl+click
            // adds the band to the selection.
            onPointerDown={(event) => {
              if (
                event.button === 0 &&
                (event.ctrlKey || event.metaKey) &&
                onResetFrequency
              ) {
                event.stopPropagation();
                event.preventDefault();
                onResetFrequency(filter.id);
              }
            }}
            onDoubleClick={() => onResetFrequency?.(filter.id)}
            // Only a keyboard activation: a pointer press already reached the
            // wrapper above, and answering the click as well toggled a
            // Ctrl-click twice, which put the band straight back in the
            // selection it had just left. A click from Enter or Space has no
            // pointer and reports a detail of zero.
            onClick={(event) => {
              if (event.detail === 0) {
                onSelect?.(filter.id, event);
              }
            }}
          >
            {filter.frequency >= 1000
              ? `${Number((filter.frequency / 1000).toFixed(1))}k`
              : filter.frequency}
          </button>
          <div className="col center slider">
            <Slider
              name={`${filter.frequency}-gain`}
              ariaLabel={t('eq.band.gainSlider', {
                frequency: frequencyText(filter.frequency),
              })}
              min={MIN_GAIN}
              max={MAX_GAIN}
              value={filter.gain}
              sliderHeight={sliderHeight}
              setValue={handleGainSubmit}
              onKeyboardSelect={(event) => onSelect?.(filter.id, event)}
              isReadOnly={isGainDisabled}
              colorProgress={colorProgress}
              ink={ink}
              isRolled={isRolled}
              showNumberInput={false}
            />
          </div>
          <span className="band-gain-caption">
            {filter.gain > 0 ? '+' : ''}
            {filter.gain.toFixed(1)}
          </span>
        </div>
        {tools}
      </div>
    );
  },
);

// Memoised: a drag on one band re-rendered all of them at every step, and
// React writes a controlled input's `name` and `type` again on each render,
// which restyled every slider and laid the whole page out again — about 7 ms
// a step at 1440x900, measured. Its callbacks take the band's id so the row
// can keep them stable (`MainContent`).
export default memo(FrequencyBand);
