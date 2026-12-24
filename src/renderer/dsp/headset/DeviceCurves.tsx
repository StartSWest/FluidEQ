/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, type ReactNode } from 'react';
import type { IMyCurve } from 'common/myCurves';
import { responseOfText } from '../../eq/correctionResponse';
import { SOURCE_NAMES } from '../../eq/MyCurveRow';
import { useTranslation } from '../../utils/I18nContext';
import DeviceSaid from './DeviceSaid';
import SeenList from './SeenList';

interface IDeviceCurvesProps {
  shown: IMyCurve[];
  picked: IMyCurve | undefined;
  onPick: (curve: IMyCurve) => void;
  onApply: (curve: IMyCurve) => void;
  isPlaying: (curve: IMyCurve) => boolean;
  /** Said where the list has nothing in it. */
  note: string;
  /** The same in a few words, where the curve in hand would stand. */
  title: string;
  /** The row of the curve in hand: its presses and its menu. */
  children: ReactNode;
}

/**
 * The list on a theme's device: every curve in the device's own window, one
 * of them in hand, and that one's row behind the drawing for its presses.
 */
const DeviceCurves = ({
  shown,
  picked,
  onPick,
  onApply,
  isPlaying,
  note,
  title,
  children,
}: IDeviceCurvesProps) => {
  const { t, locale } = useTranslation();
  const metaOf = ({ source, addedAt }: IMyCurve) =>
    `${t(SOURCE_NAMES[source])} · ${t('myCurves.added', {
      date: new Date(addedAt).toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
      }),
    })}`;
  const response = useMemo(() => responseOfText(picked?.text), [picked?.text]);
  return (
    <>
      {/* One or the other, never one with nothing to say: what a device was
          told stays on it until the component that said it goes. */}
      {picked ? (
        <DeviceSaid
          id="pick"
          control={{
            value: response,
            text: { text: picked.name, sub: metaOf(picked) },
          }}
        />
      ) : (
        <DeviceSaid id="pick.none" control={{ text: { text: title } }} />
      )}
      <SeenList
        label={t('myCurves.tab.mine')}
        count={shown.length}
        rowAt={(index) => ({
          key: shown[index].id,
          name: shown[index].name,
          meta: metaOf(shown[index]),
          isPlaying: isPlaying(shown[index]),
          curve: shown[index].text,
        })}
        picked={picked ? shown.indexOf(picked) : -1}
        onPick={(index) => onPick(shown[index])}
        onChoose={() => {
          if (picked) {
            onApply(picked);
          }
        }}
        note={note}
      />
      {children}
    </>
  );
};

export default DeviceCurves;
