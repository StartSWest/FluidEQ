/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, useState } from 'react';
import type { IOpraCurve, IOpraProduct } from 'common/constants';
import {
  compactSearchText,
  matchesSearchTerms,
  searchTerms,
} from 'common/searchText';
import { DeviceHand, DeviceOnly } from '../../device/deviceStage';
import { responseOfText } from '../../eq/correctionResponse';
import { opraProductLabel } from '../../opraProducts';
import { useTranslation } from '../../utils/I18nContext';
import DeviceSaid from './DeviceSaid';
import SeenField from './SeenField';
import SeenList from './SeenList';

interface IDeviceLibraryProps {
  products: readonly IOpraProduct[];
  current: string;
  /** The headphone whose correction plays, whichever is in hand. */
  playing: string | undefined;
  /** The measurement in hand, and its text once the library gave it. */
  curve: IOpraCurve | undefined;
  text: string | undefined;
  onPick: (id: string) => void;
  /** What Apply does, while there is something to apply. */
  onApply: (() => Promise<void>) | undefined;
}

/**
 * The library on a theme's device: the headphones in the device's own window
 * with the field that searches them, where the page has one menu for both.
 */
const DeviceLibrary = ({
  products,
  current,
  playing,
  curve,
  text,
  onPick,
  onApply,
}: IDeviceLibraryProps) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const indexed = useMemo(
    () =>
      products.map((product) => ({
        product,
        text: compactSearchText(`${opraProductLabel(product)} ${product.id}`),
      })),
    [products],
  );
  const shown = useMemo(() => {
    const terms = searchTerms(query);
    return terms.length === 0
      ? products
      : indexed
          .filter(({ text }) => matchesSearchTerms(text, terms))
          .map(({ product }) => product);
  }, [indexed, products, query]);
  const response = useMemo(() => responseOfText(text), [text]);
  return (
    <>
      <SeenField
        label={t('autoeq.searchModels')}
        value={query}
        onChange={setQuery}
      />
      <SeenList
        label={t('autoeq.deviceAria')}
        count={shown.length}
        rowAt={(index) => ({
          key: shown[index].id,
          name: shown[index].name,
          meta: `${shown[index].vendor} · ${t('opra.curveCount', {
            count: shown[index].curves.length,
          })}`,
          isPlaying: shown[index].id === playing,
        })}
        picked={shown.findIndex(({ id }) => id === current)}
        onPick={(index) => onPick(shown[index].id)}
        onChoose={() => {
          onApply?.().catch(() => undefined);
        }}
        note={products.length === 0 ? '' : t('autoeq.noModel')}
      />
      {curve ? (
        <>
          <DeviceSaid
            id="pick"
            control={{
              value: response,
              text: {
                text: curve.details,
                sub: t('opra.createdBy', { author: curve.author }),
              },
            }}
          />
          <DeviceSaid
            id="credit"
            control={{ text: { text: t('opra.distributedBy') } }}
          />
        </>
      ) : (
        <DeviceSaid
          id="pick.second"
          control={{ text: { text: t('myCurves.save'), off: true } }}
        />
      )}
    </>
  );
};

/** The library's mark, which its licence asks for, leads to its page. */
export const DeviceMark = ({ href }: { href: string }) => (
  <DeviceOnly>
    <DeviceHand id="credit.opra">
      <a href={href} target="_blank" rel="noreferrer">
        OPRA
      </a>
    </DeviceHand>
  </DeviceOnly>
);

export default DeviceLibrary;
