/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from '../../../../../common/i18n';
import MenuIcon, { type MenuIconName } from '../../../../icons/MenuIcon';
import VoicingIcon from '../../../../icons/VoicingIcon';
import { useTranslation } from '../../../../utils/I18nContext';
import TextInput from '../../../../widgets/TextInput';

const nothing = () => undefined;

/** One row of a Library menu, as `LibraryTrackMenu` draws it. */
const Row = ({
  icon,
  label,
  hint,
  isMore = false,
  name,
}: {
  icon: MenuIconName;
  label: string;
  hint?: string;
  /** It opens another page of the menu. */
  isMore?: boolean;
  /** What a walk's moment calls the row by. */
  name?: string;
}) => (
  <button type="button" data-tour={name}>
    <MenuIcon name={icon} className="library-list__menu-icon" />
    <span>{label}</span>
    {hint && <span className="library-list__menu-key">{hint}</span>}
    {isMore && <span className="library-list__menu-more">›</span>}
  </button>
);

const Rule = () => <div className="library-list__menu-rule" role="none" />;

const Back = ({ label }: { label: string }) => (
  <button type="button" className="library-list__menu-back">
    <MenuIcon name="back" className="library-list__menu-icon" />
    <span>{label}</span>
  </button>
);

const PRESETS: readonly (readonly [string, TranslationKey])[] = [
  ['pop', 'dsp.eqPreset.pop'],
  ['rock', 'dsp.eqPreset.rock'],
  ['jazz', 'dsp.eqPreset.jazz'],
  ['electronic', 'dsp.eqPreset.electronic'],
];

/**
 * A song's right-click menu in the Library, on its first page, on Sound or
 * on "Choose a sound", as `LibraryTrackMenu` and `LibrarySoundMenu` draw
 * them: the real ones hang off the press and act on the listener's library.
 */
export default function TourSongMenu({
  page,
  own,
  isQueued = false,
}: {
  /** Opened on a song of Up next, which is not offered to it again. */
  isQueued?: boolean;
  page: 'song' | 'sound' | 'choose';
  /** The song's own preset, by name, first in its list. */
  own: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="library-list__menu" role="menu">
      {page === 'song' && (
        <>
          <Row icon="play" label={t('library.play')} />
          {!isQueued && <Row icon="queueAdd" label={t('library.queueAdd')} />}
          <Rule />
          <Row icon="star" label={t('library.playlist.addToFavorites')} />
          <Row icon="playlistAdd" label={t('library.playlist.addTo')} isMore />
          <Rule />
          <Row
            icon="eqBars"
            label={t('library.sound.title')}
            isMore
            name="sound"
          />
          <Row
            icon="smart"
            label={t('smartPreset.title')}
            hint={t('smartPreset.row.key')}
            name="smart"
          />
          <Row icon="sparkle" label={t('soundChat.title')} name="tune" />
          <Rule />
          <Row
            icon="pencil"
            label={t('library.tags.menu.edit')}
            hint={t('library.tags.menu.shortcut')}
          />
          <Row
            icon="checkAll"
            label={t('library.tags.menu.fix')}
            hint={t('library.tags.menu.fixShortcut')}
          />
          <Rule />
          <Row icon="microphone" label={t('library.karaoke.send')} />
          <Row icon="external" label={t('library.reveal')} />
        </>
      )}
      {page === 'sound' && (
        <>
          <Back label={t('library.sound.title')} />
          <p className="library-sound-menu__current">
            {t('library.sound.ownIs', { preset: own })}
          </p>
          <Row
            icon="eqBars"
            label={t('library.sound.choose')}
            isMore
            name="choose"
          />
          <Row
            icon="waveform"
            label={t('library.sound.usePlaying')}
            hint={t('library.sound.usePlayingHint')}
          />
          <Rule />
          <Row icon="clear" label={t('library.sound.forgetOwn')} />
        </>
      )}
      {page === 'choose' && (
        <>
          <Back label={t('library.sound.choose')} />
          <div className="library-list__menu-field">
            <TextInput
              value=""
              ariaLabel={t('library.sound.search')}
              placeholder={t('library.sound.search')}
              isDisabled={false}
              errorMessage=""
              handleChange={nothing}
              handleSubmit={nothing}
              handleEscape={nothing}
            />
          </div>
          <div className="library-sound-menu__list">
            <p className="library-list__menu-subject">
              {t('library.sound.ownSong')}
            </p>
            <Row icon="sparkle" label={own} name="own" />
            <Row icon="trash" label={t('library.sound.ownDelete')} />
            <p className="library-list__menu-subject">
              {t('dsp.eqPresetGroup.genre')}
            </p>
            {PRESETS.map(([id, label]) => (
              <button key={id} type="button">
                <span className="library-sound-menu__glyph" aria-hidden="true">
                  <VoicingIcon profileId={id} />
                </span>
                <span>{t(label)}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
