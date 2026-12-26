/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId, useState } from 'react';
import {
  IOwnRoom,
  IRoomPreview,
  OWN_ROOM_NAME_MAX,
} from '../../../common/dsp/roomImport';
import { useTranslation } from '../../utils/I18nContext';
import { recordedAngles } from './recordedRoom';
import RoomPlan from './RoomPlan';

interface IRoomImportProps {
  preview: IRoomPreview;
  /** Kept and played; rejects with the reason when it could not be kept. */
  onKeep: (name: string, ownEars: boolean) => Promise<IOwnRoom>;
}

/**
 * What the app understood of the files, before anything is kept: which file
 * is which speaker, drawn and listed, and the one thing no file says, whose
 * ears it was recorded in.
 */
const RoomImport = ({ preview, onKeep }: IRoomImportProps) => {
  const { t } = useTranslation();
  const [name, setName] = useState(preview.name.slice(0, OWN_ROOM_NAME_MAX));
  const [ownEars, setOwnEars] = useState(false);
  const [isKeeping, setIsKeeping] = useState(false);
  const [failure, setFailure] = useState('');
  const nameId = useId();
  const speakers = preview.speakers.map(([speaker]) => speaker);

  const keep = async () => {
    setIsKeeping(true);
    try {
      await onKeep(name, ownEars);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
      setIsKeeping(false);
    }
  };

  return (
    <div className="recorded-room">
      <div className="recorded-room__plan">
        <RoomPlan speakers={recordedAngles(0, speakers)} />
      </div>
      <div className="recorded-room__facts">
        <label className="recorded-room__field" htmlFor={nameId}>
          {t('dsp.room.recorded.name')}
          <input
            id={nameId}
            className="dsp-import__name"
            value={name}
            maxLength={OWN_ROOM_NAME_MAX}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <ul className="recorded-room__files">
          {preview.speakers.map(([speaker, file]) => (
            <li key={speaker}>
              <b>{speaker}</b>
              <span>
                {file}
                {preview.mirrored.includes(speaker) ? (
                  <small>{t('dsp.room.recorded.mirrored')}</small>
                ) : undefined}
              </span>
            </li>
          ))}
        </ul>
        {preview.leftOut ? (
          <p className="recorded-room__note">
            {t('dsp.room.recorded.leftOut')}
          </p>
        ) : undefined}
        <fieldset className="recorded-room__ears">
          <legend>{t('dsp.room.recorded.recordedWith')}</legend>
          {([false, true] as const).map((own) => (
            <label key={String(own)} htmlFor={`${nameId}-ears-${own}`}>
              <input
                id={`${nameId}-ears-${own}`}
                type="radio"
                name={`${nameId}-ears`}
                checked={ownEars === own}
                onChange={() => setOwnEars(own)}
              />
              {t(
                own
                  ? 'dsp.room.recorded.ownEars'
                  : 'dsp.room.recorded.dummyHead',
              )}
            </label>
          ))}
        </fieldset>
        {failure !== '' ? (
          <p className="recorded-room__refusal" role="alert">
            {failure}
          </p>
        ) : undefined}
        <button
          type="button"
          className="button small"
          disabled={isKeeping || name.trim() === ''}
          onClick={keep}
        >
          {t('dsp.room.recorded.save')}
        </button>
      </div>
    </div>
  );
};

export default RoomImport;
