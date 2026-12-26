/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import type { IShownChannels } from '../../audio/channelReader';
import { useTranslation } from '../../utils/I18nContext';
import { SUBWOOFER, surroundPlaces } from './surroundField';

/** Degrees from straight ahead to a share of the ring's half width and height. */
const placeOf = (degrees: number) => {
  const turn = (degrees * Math.PI) / 180;
  return { '--x': Math.sin(turn), '--y': -Math.cos(turn) } as CSSProperties;
};

/** What does not move of the ring: its circles, and each speaker by name. */
export const SurroundRing = ({ names }: { names: readonly string[] }) => (
  <>
    {['is-rim', 'is-three', 'is-two', 'is-one'].map((circle) => (
      <span key={circle} className={`surround-field__circle ${circle}`} />
    ))}
    {surroundPlaces(names).map(({ name, degrees }) => (
      <span
        key={name}
        className="surround-field__speaker"
        style={placeOf(degrees)}
      >
        {name}
      </span>
    ))}
    {names.includes(SUBWOOFER) && (
      <span className="surround-field__low">{SUBWOOFER}</span>
    )}
  </>
);

/** 5.1, 7.1: how many stand round the listener, and how many below. */
const layoutName = (names: readonly string[]): string => {
  const low = names.includes(SUBWOOFER) ? 1 : 0;
  return `${names.length - low}.${low}`;
};

const SOURCE_KEYS = {
  song: 'graph.channels.song',
  output: 'graph.channels.output',
} as const;

/** What has those channels: left and right beside it are the output's. */
export const SurroundSource = ({ shown }: { shown: IShownChannels }) => {
  const { t } = useTranslation();
  return (
    <span className="surround-field__source">
      <b>{layoutName(shown.names)}</b>
      <span>{t(SOURCE_KEYS[shown.source])}</span>
    </span>
  );
};
