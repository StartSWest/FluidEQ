/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState, type ReactElement } from 'react';
import { FLUIDEQ_CREATOR_ID } from 'common/plusGallery';
import type { TSceneReviewNotice } from 'common/sceneReviewNotice';
import { lookIdOfOwned } from 'common/sceneStore';
import { useAccount } from '../account/accountStore';
import { useScenePicture } from '../plus/scenePictures';

/**
 * The scene a review notice is about, in its own picture (Ivan, 2026-12-16:
 * "show thumbnails on this messages too"), with the notice's mark on its
 * corner. The gallery's picture of the version members have: the approved
 * one, or the one a refused update leaves in place. A first version sent
 * back has none in the gallery (its review files are tidied once answered),
 * and neither has a signed-out window: the mark alone stands then, as before.
 *
 * The box is the picture's size from the first frame, filled with the
 * scene's own colours until the picture comes, so the notice never moves.
 */
export default function SceneNoticePicture({
  notice,
  mark,
}: {
  notice: TSceneReviewNotice;
  mark: ReactElement;
}) {
  const me = useAccount().identity?.id;
  const version =
    notice.kind === 'approved' ? notice.version : notice.liveVersion;
  const authorId = notice.official ? FLUIDEQ_CREATOR_ID : me;
  if (version === undefined || authorId === undefined) {
    return mark;
  }
  return (
    <ScenePicture
      authorId={authorId}
      sceneId={notice.sceneId}
      version={version}
      swatch={notice.swatch}
      mark={mark}
    />
  );
}

function ScenePicture({
  authorId,
  sceneId,
  version,
  swatch,
  mark,
}: {
  authorId: string;
  sceneId: string;
  version: number;
  swatch: readonly string[];
  mark: ReactElement;
}) {
  const [box, setBox] = useState<HTMLSpanElement | null>(null);
  const picture = useScenePicture(
    {
      lookId: lookIdOfOwned(authorId, sceneId) ?? `${authorId}/${sceneId}`,
      authorId,
      sceneId,
      version,
    },
    box,
  );
  return (
    <span
      ref={setBox}
      className="scene-notice-picture"
      style={{
        background: `linear-gradient(135deg, ${swatch.join(', ')})`,
      }}
    >
      {picture.state === 'ready' && (
        <img
          className="scene-notice-picture__image"
          src={picture.url}
          alt=""
          draggable={false}
        />
      )}
      <span className="scene-notice-picture__mark">{mark}</span>
    </span>
  );
}
