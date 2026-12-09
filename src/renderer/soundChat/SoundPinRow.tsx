/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import Glyph from '../community/Glyph';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { unpinSoundReference, useSoundChat } from './soundChatStore';
import { SOUND_PIN_ICONS } from './SoundPinPicker';

/**
 * What is pinned to the message being written, over its box: each reference
 * a chip that comes off with its ×, and the Pin key that opens the picker
 * for anybody who does not type an `@`.
 */
export default function SoundPinRow({ onPin }: { onPin: () => void }) {
  const { t } = useTranslation();
  const { pins } = useSoundChat();
  return (
    <div className="sound-pins">
      <button
        type="button"
        className="sound-pins__add"
        title={t('soundChat.pin.addHint')}
        onClick={onPin}
      >
        <span aria-hidden="true">@</span>
        {t('soundChat.pin.add')}
      </button>
      {pins.map((pin) => (
        <span key={`${pin.kind}/${pin.name}`} className="sound-pins__chip">
          <MenuIcon name={SOUND_PIN_ICONS[pin.kind]} />
          <span className="sound-pins__name">{pin.name}</span>
          <button
            type="button"
            aria-label={t('soundChat.pin.remove', { name: pin.name })}
            title={t('soundChat.pin.remove', { name: pin.name })}
            onClick={() => unpinSoundReference(pin)}
          >
            <Glyph name="close" />
          </button>
        </span>
      ))}
    </div>
  );
}
