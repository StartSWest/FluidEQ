/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ICrossfadeShape } from '../../common/dsp/crossfadeShape';
import { DeviceHand } from '../device/deviceStage';
import { useTranslation } from '../utils/I18nContext';
import RichPick from '../widgets/RichPick';
import type { ISavedCrossfadeCurve } from './crossfadeCurves';
import { crossfadeGain } from './deckCrossfade';
import DspBarIcon from './DspBarIcon';

interface IProps {
  saved: readonly ISavedCrossfadeCurve[];
  /** The one the fade is running, if it is running one of them. */
  applied: ISavedCrossfadeCurve | undefined;
  isDisabled: boolean;
  onApply: (shape: ICrossfadeShape) => void;
  onSave: () => void;
  onDelete: (id: string) => void;
}

const ICON_STEPS = 12;

/** One song's side of a shape, in a box of 24. */
const sidePath = (shape: ICrossfadeShape, isIncoming: boolean): string =>
  Array.from({ length: ICON_STEPS + 1 }, (_, step) => {
    const share = step / ICON_STEPS;
    const x = (2 + share * 20).toFixed(1);
    const y = (
      20 -
      crossfadeGain('custom', share, isIncoming, shape) * 16
    ).toFixed(1);
    return `${step === 0 ? 'M' : 'L'}${x} ${y}`;
  }).join('');

const ShapeIcon = ({ shape }: { shape: ICrossfadeShape }) => (
  <svg
    className="rich-pick__glyph"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d={sidePath(shape, false)} />
    <path d={sidePath(shape, true)} opacity="0.6" />
  </svg>
);

/**
 * The saved shapes as one window to pick from, which is what a theme's device
 * draws for them: FluidEQ's own page shows each on a pill of its own
 * (`DspCrossfadeCurveLibrary`), with its remove button. Here the one in force
 * is deleted from the foot of the list, where a new one is saved from too.
 */
const DspCrossfadeCurvePick = ({
  saved,
  applied,
  isDisabled,
  onApply,
  onSave,
  onDelete,
}: IProps) => {
  const { t } = useTranslation();
  const name = t('dsp.crossfade.shapeSection');
  return (
    <DeviceHand
      id="shape.menu"
      control={{ text: { text: applied?.name ?? '' } }}
    >
      <RichPick
        entries={saved.map((curve) => ({
          id: curve.id,
          name: curve.name,
          hint: t(
            curve.id === applied?.id
              ? 'dsp.crossfade.curveApplied'
              : 'dsp.crossfade.applyCurve',
          ),
          group: '',
          icon: <ShapeIcon shape={curve.shape} />,
        }))}
        groupLabel={() => ''}
        activeId={applied?.id ?? ''}
        onPick={(id) => {
          const curve = saved.find((entry) => entry.id === id);
          if (curve) {
            onApply(curve.shape);
          }
        }}
        placeholder={name}
        placeholderIcon={undefined}
        triggerAriaLabel={name}
        triggerTitle={name}
        disabled={isDisabled}
        renderFooter={(close) => (
          <>
            <button
              type="button"
              className="rich-pick__action"
              onClick={() => {
                close();
                onSave();
              }}
            >
              <DspBarIcon name="save" />
              {t('dsp.crossfade.saveCurve')}
            </button>
            {applied && (
              <button
                type="button"
                className="rich-pick__action"
                onClick={() => {
                  close();
                  onDelete(applied.id);
                }}
              >
                <DspBarIcon name="delete" />
                {`${t('dsp.crossfade.deleteCurve')}: ${applied.name}`}
              </button>
            )}
          </>
        )}
      />
    </DeviceHand>
  );
};

export default DspCrossfadeCurvePick;
