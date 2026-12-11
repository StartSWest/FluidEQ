/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import Glyph from '../../community/Glyph';
import { useTranslation } from '../../utils/I18nContext';
import type { IComposerKit } from './StudioChatComposer';

/**
 * A message's pictures as two buttons in the box's bar: the stage's camera
 * and a picture from the computer. What a chat with nothing more to add has
 * (`StudioChatAdd.tsx` is the scene chat's).
 */
export default function StudioChatPictureButtons({
  kit,
}: {
  kit: IComposerKit;
}) {
  const { t } = useTranslation();
  return (
    <>
      {/* The camera alone; its words go to its name and hint. It takes the
          picture at once, which then stands in the box to be drawn on, and
          lights while one will go with the message; pressed again, it takes
          the picture off. */}
      <button
        type="button"
        className={`studio-chat__attach${kit.capturing ? ' is-running' : ''}`}
        aria-pressed={kit.attached}
        // Pressed with a picture on the message, it takes it off - the
        // stage's or one from outside alike. Its name says a picture is on,
        // never "remove", which is the picture's own ×: two buttons of one
        // name cannot be told apart by a screen reader.
        aria-label={t(
          kit.attached ? 'studioChat.attached' : 'studioChat.attach',
        )}
        title={t('studioChat.attachHint')}
        disabled={!kit.canCapture || kit.blocked || kit.capturing}
        onClick={kit.attached ? kit.detach : kit.capture}
      >
        <Glyph name="camera" />
      </button>
      {/* A picture from the computer, the camera's neighbour: chosen here,
          pasted with Ctrl+V or dropped on the box. */}
      <button
        type="button"
        className="studio-chat__attach"
        aria-label={t('studioChat.attachPicture')}
        title={t('studioChat.attachPictureHint')}
        disabled={kit.blocked}
        onClick={kit.choosePicture}
      >
        <Glyph name="image" />
      </button>
    </>
  );
}
