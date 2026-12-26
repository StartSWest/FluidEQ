/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useTranslation } from '../utils/I18nContext';
import { capText, HELD_KEYS, type IKeyWriter, type TKeyId } from './keyWriting';
import { KeyCaps, KeyCombos } from './KeyCaps';
import type { IShownPlace, IShownRow } from './shownKeys';

interface IKeyReadoutProps {
  writer: IKeyWriter;
  /** What the list shows now, the searched rows alone while searching. */
  places: readonly IShownPlace[];
  isSearching: boolean;
  held: ReadonlySet<TKeyId>;
  told: IShownRow | undefined;
}

/** The line under the keyboard: what its lights are about. */
export default function KeyReadout({
  writer,
  places,
  isSearching,
  held,
  told,
}: IKeyReadoutProps) {
  const { t } = useTranslation();
  if (told) {
    const place = places.find(({ rows }) =>
      rows.some(({ id }) => id === told.id),
    );
    return (
      <>
        <KeyCombos combos={told.combos} />
        <strong>{told.say}</strong>
        <span className="keys-readout__hint">{place?.name}</span>
      </>
    );
  }
  if (isSearching) {
    const count = places.reduce((sum, { rows }) => sum + rows.length, 0);
    return (
      <>
        <strong>
          {t(count === 1 ? 'keys.foundOne' : 'keys.found', { count })}
        </strong>
        <span className="keys-readout__hint">{t('keys.foundLit')}</span>
      </>
    );
  }
  if (held.size > 0) {
    const caps = HELD_KEYS.filter((id) => held.has(id)).map((id) => ({
      id,
      text: capText(id, writer),
      isMouse: false,
    }));
    return (
      <>
        <KeyCaps caps={caps} />
        <strong>
          {t('keys.goWith', {
            keys: caps.map(({ text }) => text).join(writer.isMac ? '' : ' + '),
          })}
        </strong>
        <span className="keys-readout__hint">{t('keys.pressOne')}</span>
      </>
    );
  }
  return (
    <>
      <strong>{t('keys.answerHere')}</strong>
      <span className="keys-readout__hint">
        {t('keys.hold', {
          ctrl: capText(writer.isMac ? 'Meta' : 'Control', writer),
          shift: capText('Shift', writer),
          alt: capText('Alt', writer),
        })}
      </span>
    </>
  );
}
