/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { LIBRARY_ROOMS } from '../../../common/dsp/recordedRooms';
import DialogFrame from '../../components/DialogFrame';
import { recordedAngles } from '../../dsp/rooms/recordedRoom';
import RoomDetail from '../../dsp/rooms/RoomDetail';
import RoomPlan from '../../dsp/rooms/RoomPlan';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import SegmentedControl from '../../widgets/SegmentedControl';
import '../../styles/RecordedRooms.scss';

const nothing = () => undefined;

/**
 * The Room's library of recorded rooms, on its first one: the dialog's own
 * parts with the rooms that come with the app. It asks for none of the
 * listener's own and puts no room on.
 */
export default function RoomLibraryDrawing() {
  const { t } = useTranslation();
  const [shown] = LIBRARY_ROOMS;
  return (
    <DialogFrame
      className="recorded-rooms"
      icon={<MenuIcon name="surround" />}
      title={t('dsp.room.recorded.title')}
      titleId="room-library-figure-title"
      description={t('dsp.room.recorded.hint')}
      rail={
        <div className="recorded-rooms__rail">
          <SegmentedControl
            name={t('dsp.room.recorded.title')}
            value="library"
            options={[
              { value: 'mine', label: t('dsp.room.recorded.mine') },
              { value: 'library', label: t('dsp.room.recorded.library') },
            ]}
            onChange={nothing}
          />
          <ul className="recorded-rooms__list">
            {LIBRARY_ROOMS.map((room) => (
              <li key={room.key}>
                <button
                  type="button"
                  className="recorded-rooms__row"
                  aria-pressed={room === shown}
                >
                  <RoomPlan speakers={recordedAngles(room.key)} />
                  <span>
                    <strong>{room.name}</strong>
                    <small>{room.place}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <RoomDetail library={shown} isPlaying={false} onUse={nothing} />
    </DialogFrame>
  );
}
