/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef } from 'react';
import { useLookPreview } from '../store/useLookPreview';
import type { IDressSubject } from './dressLooks';
import { setDressTint, tintOf } from './dressTint';
import { firstPicture, THEME_PICTURE } from './SubjectPicture';

/** The picture a subject is known by, once it is here. */
export const useSubjectSource = ({
  look,
  shipped,
}: IDressSubject): string | undefined => {
  const stores = useLookPreview(
    look?.id ?? '',
    look && !shipped ? firstPicture(look) : undefined,
  );
  return shipped?.src ?? stores;
};

/** The pixels the ground is painted from: colours seen from far away. */
const FAR = { width: 12, height: 7 };
/** Enough of them to tell a lit button from the wall behind it. */
const NEAR = { width: 64, height: 38 };
/** Under the picture, and over it: dark enough for white words anywhere. */
const FLOOR = '#0a1016';
const SHADE = [
  [0, 0.62],
  [0.45, 0.5],
  [1, 0.78],
] as const;

const draw = (
  context: CanvasRenderingContext2D,
  picture: HTMLImageElement,
  isTheStores: boolean,
) => {
  const [x, y, wide, high] = isTheStores
    ? THEME_PICTURE.window
    : [0, 0, picture.naturalWidth, picture.naturalHeight];
  const { width, height } = context.canvas;
  context.drawImage(picture, x, y, wide, high, 0, 0, width, height);
};

/** The picture small and shaded, on the pane's own canvas. */
const paint = (
  canvas: HTMLCanvasElement,
  picture: HTMLImageElement,
  isTheStores: boolean,
) => {
  const context = canvas.getContext('2d');
  if (!context) {
    return;
  }
  context.fillStyle = FLOOR;
  context.fillRect(0, 0, canvas.width, canvas.height);
  draw(context, picture, isTheStores);
  const shade = context.createLinearGradient(0, 0, 0, canvas.height);
  SHADE.forEach(([at, dark]) =>
    shade.addColorStop(at, `rgba(4, 8, 14, ${dark})`),
  );
  context.fillStyle = shade;
  context.fillRect(0, 0, canvas.width, canvas.height);
};

/** The colour that stands out of it, where its pixels are the page's to read. */
const readTint = (
  picture: HTMLImageElement,
  isTheStores: boolean,
): string | undefined => {
  const canvas = document.createElement('canvas');
  canvas.width = NEAR.width;
  canvas.height = NEAR.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    return undefined;
  }
  draw(context, picture, isTheStores);
  return tintOf(context.getImageData(0, 0, NEAR.width, NEAR.height).data);
};

/**
 * What the large view stands on: the picture's own colours, as they are seen
 * from far away, so the page behind it is put out without going black. It is
 * one small canvas stretched, and not a blur, which would be worked out again
 * at every frame of what moves over it.
 *
 * Two of them, one for each pane a theme's frame parts the window into; the
 * second is not there without one. Painted and never read back: in the app as
 * it is installed its own pictures are files, whose pixels a page may draw and
 * may not copy, so a picture made of this canvas was refused there.
 */
export default function StageGround({
  src,
  isTheStores = false,
  tint,
}: {
  src: string | undefined;
  /** The Store's own picture of a theme, with more in it than the window. */
  isTheStores?: boolean;
  /** The colour it lends: known, read off the picture, or none. */
  tint?: string | 'read';
}) {
  const sideRef = useRef<HTMLCanvasElement>(null);
  const pageRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    setDressTint(tint === 'read' ? undefined : tint);
    return () => setDressTint(undefined);
  }, [tint, src]);
  useEffect(() => {
    if (!src) {
      return undefined;
    }
    let isLive = true;
    const picture = new Image();
    if (isTheStores) {
      picture.crossOrigin = 'anonymous';
    }
    picture.src = src;
    picture
      .decode()
      .then(() => {
        if (!isLive) {
          return undefined;
        }
        [sideRef.current, pageRef.current].forEach((canvas) => {
          if (canvas) {
            paint(canvas, picture, isTheStores);
          }
        });
        if (tint === 'read') {
          setDressTint(readTint(picture, isTheStores));
        }
        return undefined;
      })
      // No picture, or one whose pixels are not the page's to read: the
      // ground stays plain, and the colours the window's own.
      .catch(() => undefined);
    return () => {
      isLive = false;
    };
  }, [src, isTheStores, tint]);
  return (
    <>
      <canvas
        ref={sideRef}
        width={FAR.width}
        height={FAR.height}
        className="dress-stage__pane"
        aria-hidden="true"
      />
      <canvas
        ref={pageRef}
        width={FAR.width}
        height={FAR.height}
        className="dress-stage__pane dress-stage__pane--page"
        aria-hidden="true"
      />
    </>
  );
}

/** A theme lends its colour too; a piece leaves the window its own. */
export function SubjectGround({ subject }: { subject: IDressSubject }) {
  const { shipped, kind } = subject;
  const src = useSubjectSource(subject);
  const isTheme = kind === 'theme';
  return (
    <StageGround
      src={src}
      isTheStores={isTheme && shipped === undefined}
      tint={isTheme ? (shipped?.accent ?? 'read') : undefined}
    />
  );
}
