/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useMemo, useState } from 'react';
import type { ErrorDescription } from 'common/errors';
import { OPRA_SOURCE_ID, type IOpraProduct } from 'common/constants';
import { getHeadphoneGraphicEq } from 'common/headphone';
import { DeviceHand } from '../../device/deviceStage';
import type { TActiveLayers } from '../../components/useActiveLayers';
import { isCurveApplied } from '../../eq/appliedCurve';
import { responseOfHeadphone } from '../../eq/correctionResponse';
import { SOURCE_NAMES } from '../../eq/MyCurveRow';
import { useMyCurves } from '../../eq/myCurvesStore';
import {
  knownOpraProducts,
  loadOpraProducts,
  opraProductLabel,
} from '../../opraProducts';
import { useFluidEqLayers } from '../../utils/FluidEqContext';
import { useTranslation } from '../../utils/I18nContext';
import DeviceSaid from './DeviceSaid';
import StrengthHand from './StrengthHand';
import '../../styles/HeadsetDevice.scss';

/** What plays, in the device's words: whose they are, and which correction. */
const usePlayingWords = (name: string) => {
  const { t, locale } = useTranslation();
  const { headphone, headset, headsetSource, headsetTarget } =
    useFluidEqLayers();
  const curves = useMyCurves();
  const [products, setProducts] = useState<readonly IOpraProduct[]>(
    () => knownOpraProducts() ?? [],
  );
  const isOpra = headset !== undefined && headsetSource === OPRA_SOURCE_ID;
  // The library is read once for the window, and this page is where it is
  // browsed; without it the name alone is said.
  useEffect(() => {
    if (!isOpra) {
      return undefined;
    }
    const abort = new AbortController();
    loadOpraProducts()
      .then((known) => {
        if (!abort.signal.aborted) {
          setProducts(known);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => abort.abort();
  }, [isOpra]);

  const bandCount = Object.keys(
    headphone?.apoOverride?.filters ?? headphone?.filters ?? {},
  ).length;
  const isGraphic =
    headphone !== undefined &&
    getHeadphoneGraphicEq({ ...headphone, intensity: 1 }).length > 0;
  const bands = isGraphic
    ? 'GraphicEQ'
    : t('eq.layers.eq.bands', { count: bandCount });

  if (isOpra) {
    const product = products.find(({ id }) => id === headset);
    const curve = product?.curves.find(({ id }) => id === headsetTarget);
    return {
      text: product ? opraProductLabel(product) : name,
      sub: curve ? `${curve.details} · ${curve.author}` : '',
      bands,
    };
  }
  const kept = curves.find(({ text }) => isCurveApplied(text, headphone));
  return {
    text: name,
    sub: kept
      ? `${t(SOURCE_NAMES[kept.source])} · ${t('myCurves.added', {
          date: new Date(kept.addedAt).toLocaleDateString(locale, {
            day: 'numeric',
            month: 'short',
          }),
        })}`
      : '',
    bands,
  };
};

interface IPlayingProps {
  active: TActiveLayers;
  layer: TActiveLayers['layers'][number];
}

/** The correction playing: how much of it, and the press that takes it away. */
const PlayingHands = ({ active, layer }: IPlayingProps) => {
  const { t } = useTranslation();
  const { isBlockingError, isEnabled, setGlobalError, headphone } =
    useFluidEqLayers();
  const words = usePlayingWords(layer.name);
  const response = useMemo(() => responseOfHeadphone(headphone), [headphone]);
  const isDisabled = isBlockingError || !isEnabled;
  const removeLabel =
    layer.clearHint ?? t('eq.layers.remove', { layer: layer.label });
  return (
    <>
      <DeviceSaid id="playing" control={{ text: words }} />
      <DeviceSaid id="curve" control={{ value: response }} />
      <StrengthHand active={active} layer={layer} isDisabled={isDisabled} />
      <DeviceHand id="correction.remove">
        <button
          type="button"
          aria-label={removeLabel}
          title={removeLabel}
          disabled={isDisabled}
          onClick={() => {
            layer
              .onClear()
              .catch((error: unknown) =>
                setGlobalError(error as ErrorDescription),
              );
          }}
        />
      </DeviceHand>
    </>
  );
};

/**
 * What a theme's device does with the correction playing, in place of the
 * chip FluidEQ's own page has (`ActiveLayerChips.tsx`): the same strength and
 * the same ×, each where the device drew it.
 */
const HeadsetHands = ({ active }: { active: TActiveLayers }) => {
  const [layer] = active.layers;
  return layer ? <PlayingHands active={active} layer={layer} /> : undefined;
};

export default HeadsetHands;
