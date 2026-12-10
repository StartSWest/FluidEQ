/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import observeShown from '../utils/observeShown';
import { keptProjectPicture, projectPicture } from './projectPictures';

interface IStudioProjectPictureProps {
  id: string;
  /** When its picture was drawn; absent for a project that has none. */
  pictureAt: number | undefined;
  /** What stands in its place until there is one. */
  glyph: TCommunityGlyph;
}

/**
 * What a project looks like, at the head of its row (Ivan, 2026-12-10: "add
 * thumbnail so it is easy to recognise projects in that list").
 *
 * The frame is there from the first frame with the project's icon in it, so
 * no name moves when a picture arrives. A picture is asked for only once its
 * row can be seen: a list of sixty opens reading the ten on screen.
 */
export default function StudioProjectPicture({
  id,
  pictureAt,
  glyph,
}: IStudioProjectPictureProps) {
  const frame = useRef<HTMLSpanElement>(null);
  const [url, setUrl] = useState(() => keptProjectPicture(id));

  useEffect(() => {
    const element = frame.current;
    if (!element || pictureAt === undefined) {
      return undefined;
    }
    let mounted = true;
    let seen = false;
    const stop = observeShown(element, (shown) => {
      seen = shown;
      if (!shown) {
        return;
      }
      projectPicture(id, pictureAt, () => mounted && seen)
        .then((next) => {
          if (mounted && next) {
            setUrl(next);
          }
          return undefined;
        })
        // `projectPicture` answers for its own failures.
        .catch(() => undefined);
    });
    return () => {
      mounted = false;
      stop();
    };
  }, [id, pictureAt]);

  return (
    <span ref={frame} className="studio-projects__picture" aria-hidden="true">
      {url ? (
        <img src={url} alt="" draggable={false} />
      ) : (
        <Glyph name={glyph} className="rich-pick__glyph" />
      )}
    </span>
  );
}
