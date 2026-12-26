/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILibraryRoom } from '../../../common/dsp/recordedRooms';
import type { IOwnRoom } from '../../../common/dsp/roomImport';
import { useFluidEqLayers } from '../../utils/FluidEqContext';
import { useTranslation } from '../../utils/I18nContext';
import { recordedAngles } from './recordedRoom';
import RoomPlan from './RoomPlan';

type TRoomDetailProps = {
  isPlaying: boolean;
  onUse: () => void;
} & (
  | { library: ILibraryRoom; own?: undefined; onRemove?: undefined }
  | { own: IOwnRoom; library?: undefined; onRemove: () => void }
);

const seconds = (value: number, locale: string): string =>
  new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'second',
    unitDisplay: 'short',
    minimumFractionDigits: 2,
  }).format(value);

/** How many speakers a room has, a pair said as what it is. */
export const speakerCount = (
  t: ReturnType<typeof useTranslation>['t'],
  count: number,
): string =>
  count === 2
    ? t('dsp.room.recorded.stereo')
    : t('dsp.room.recorded.count', { count });

/** One room, large: what it is, who recorded it and on what terms. */
const RoomDetail = ({
  isPlaying,
  onUse,
  library,
  own,
  onRemove,
}: TRoomDetailProps) => {
  const { t, locale } = useTranslation();
  const { headset } = useFluidEqLayers();
  const room = library ?? own;
  const speakers = recordedAngles(room.key, own?.speakers);
  const count = speakerCount(t, speakers.length);

  return (
    <div className="recorded-room">
      <div className="recorded-room__plan">
        <RoomPlan speakers={speakers} />
      </div>
      <div className="recorded-room__facts">
        <h3>{room.name}</h3>
        <dl>
          {library !== undefined ? (
            <>
              <dt>{t('dsp.room.recorded.where')}</dt>
              <dd>{library.place}</dd>
            </>
          ) : undefined}
          <dt>{t('dsp.room.recorded.speakers')}</dt>
          <dd>{count}</dd>
          {library !== undefined ? (
            <>
              <dt>{t('dsp.room.recorded.reverb')}</dt>
              <dd>{seconds(library.decayS, locale)}</dd>
              <dt>{t('dsp.room.recorded.recordedWith')}</dt>
              <dd>{library.head}</dd>
              <dt>{t('dsp.room.recorded.credit')}</dt>
              <dd>
                <a href={library.sourceUrl} target="_blank" rel="noreferrer">
                  {t('dsp.room.recorded.adapted', { names: library.credit })}
                </a>
              </dd>
              <dt>{t('dsp.room.recorded.licence')}</dt>
              <dd>
                <a href={library.licenceUrl} target="_blank" rel="noreferrer">
                  {library.licence}
                </a>
              </dd>
            </>
          ) : (
            <>
              <dt>{t('dsp.room.recorded.recordedWith')}</dt>
              <dd>
                {t(
                  own.ownEars
                    ? 'dsp.room.recorded.ownEars'
                    : 'dsp.room.recorded.dummyHead',
                )}
              </dd>
            </>
          )}
        </dl>
        {own?.ownEars === true && headset ? (
          <p className="recorded-room__refusal" role="status">
            {t('dsp.room.recorded.doubled')}
          </p>
        ) : undefined}
        <div className="recorded-room__actions">
          <button
            type="button"
            className="button small"
            disabled={isPlaying}
            onClick={onUse}
          >
            {t('dsp.room.recorded.use')}
          </button>
          {onRemove !== undefined ? (
            <button
              type="button"
              className="button small subtle"
              onClick={onRemove}
            >
              {t('dsp.room.recorded.remove')}
            </button>
          ) : undefined}
        </div>
      </div>
    </div>
  );
};

export default RoomDetail;
