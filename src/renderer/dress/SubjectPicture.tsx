/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import {
  previewsForSide,
  type ILookListing,
  type ILookPreviewRef,
} from '../../common/lookStore';
import { ScenePicture } from '../plus/GalleryParts';
import { LookPicture } from '../store/LookParts';
import { hasSkinPhotos, SkinCardReel } from '../store/SkinReel';
import { useLookPreview } from '../store/useLookPreview';
import type { IDressSubject } from './dressLooks';
import {
  boxIn,
  WORN_PLACES,
  WORN_WINDOW,
  type IWornPlace,
  type TBox,
  type TPieceKind,
} from './wornPlaces';

const WHOLE: TBox = [0, 0, WORN_WINDOW.width, WORN_WINDOW.height];

/**
 * The Store's first picture of a theme: its window, and the compact player
 * beside it, on a ground of the theme's own colours. Here the window alone.
 */
export const THEME_PICTURE = {
  width: 1920,
  height: 1080,
  window: [48, 138, 1340, 804] satisfies TBox,
} as const;

/** The picture a look is known by. The window it is laid in here is dark. */
export const firstPicture = (look: ILookListing): ILookPreviewRef | undefined =>
  previewsForSide(look.previews, 'dark')[0];

const hasShape = (
  { width, height }: ILookPreviewRef,
  shape: { width: number; height: number },
): boolean => Math.abs(width / height - shape.width / shape.height) < 0.02;

/** Part of a picture, filling the box it is given. */
function Cut({
  src,
  from,
  size,
}: {
  src: string;
  from: TBox;
  size: { width: number; height: number };
}) {
  return (
    <img
      className="worn-picture__cut"
      src={src}
      alt=""
      draggable={false}
      decoding="sync"
      style={boxIn([0, 0, size.width, size.height], from)}
    />
  );
}

/** Something laid in the window, at its place there. */
function Laid({ at, children }: { at: TBox; children: ReactNode }) {
  return (
    <span className="worn-picture__laid" style={boxIn(at, WHOLE)}>
      {children}
    </span>
  );
}

/** A look's own picture, cut and laid where its kind is worn. */
function PieceLaid({ look, place }: { look: ILookListing; place: IWornPlace }) {
  const preview = firstPicture(look);
  const src = useLookPreview(look.id, preview);
  if (!src || !preview) {
    return null;
  }
  // One of another shape than its kind's is shown whole, in the same place.
  return hasShape(preview, place.size) ? (
    place.laid.map(({ from, to }) => (
      <Laid key={to.join()} at={to}>
        <Cut src={src} from={from} size={place.size} />
      </Laid>
    ))
  ) : (
    <Laid at={place.laid[place.laid.length - 1].to}>
      <img className="worn-picture__whole" src={src} alt="" draggable={false} />
    </Laid>
  );
}

/** A DSP skin: its filters one after another in the large view, one in a tile. */
function SkinLaid({
  look,
  place,
  isLarge,
}: {
  look: ILookListing;
  place: IWornPlace;
  isLarge: boolean;
}) {
  return (
    <Laid at={place.laid[0].to}>
      {isLarge && hasSkinPhotos(look) ? (
        <SkinCardReel key={look.id} look={look} />
      ) : (
        <LookPicture pack={look.id} preview={firstPicture(look)} fill />
      )}
    </Laid>
  );
}

function Piece({
  subject,
  place,
  isLarge,
}: {
  subject: IDressSubject;
  place: IWornPlace;
  isLarge: boolean;
}) {
  const { look, scene } = subject;
  if (scene) {
    return (
      <Laid at={place.laid[0].to}>
        <ScenePicture scene={scene} />
      </Laid>
    );
  }
  if (!look) {
    return null;
  }
  return subject.kind === 'rack' ? (
    <SkinLaid look={look} place={place} isLarge={isLarge} />
  ) : (
    <PieceLaid look={look} place={place} />
  );
}

/** A piece worn: its part of the window, with the rest of it quieter. */
function WornPiece({
  subject,
  kind,
  isLarge,
}: {
  subject: IDressSubject;
  kind: TPieceKind;
  isLarge: boolean;
}) {
  const place = WORN_PLACES[kind];
  const { shipped } = subject;
  return (
    <span className="worn-picture">
      <span
        className="worn-picture__window"
        style={boxIn(WHOLE, isLarge ? place.view : place.tile)}
      >
        {shipped ? (
          <Laid at={place.view}>
            <img
              className="worn-picture__whole"
              src={shipped.src}
              alt=""
              draggable={false}
              decoding="sync"
            />
          </Laid>
        ) : (
          <>
            <Laid at={place.shot}>
              <img
                className="worn-picture__whole"
                src={place.ground}
                alt=""
                draggable={false}
                decoding="sync"
              />
            </Laid>
            <Piece subject={subject} place={place} isLarge={isLarge} />
            {place.over && (
              <Laid at={place.over.at}>
                <img
                  className="worn-picture__whole"
                  src={place.over.picture}
                  alt=""
                  draggable={false}
                  decoding="sync"
                />
              </Laid>
            )}
          </>
        )}
      </span>
    </span>
  );
}

/** A whole window wearing a theme. */
function ThemeWindow({ look }: { look: ILookListing }) {
  const preview = firstPicture(look);
  const src = useLookPreview(look.id, preview);
  return (
    <span className={`worn-picture${src ? '' : ' is-waiting'}`}>
      {src &&
        preview &&
        (hasShape(preview, THEME_PICTURE) ? (
          <Cut src={src} from={THEME_PICTURE.window} size={THEME_PICTURE} />
        ) : (
          <img
            className="worn-picture__whole is-window"
            src={src}
            alt=""
            draggable={false}
          />
        ))}
    </span>
  );
}

/**
 * What a look or a scene does to the window, in a picture that fills the box
 * it is given: a theme's whole window, or the part of one a piece is worn in
 * (`wornPlaces.ts`), wide in the large view and close in a tile.
 */
export default function SubjectPicture({
  subject,
  isLarge = false,
}: {
  subject: IDressSubject;
  isLarge?: boolean;
}) {
  const { kind, look, shipped } = subject;
  if (kind !== 'theme') {
    return <WornPiece subject={subject} kind={kind} isLarge={isLarge} />;
  }
  if (shipped) {
    return (
      <span className="worn-picture">
        <img
          className="worn-picture__whole is-window"
          src={shipped.src}
          alt=""
          draggable={false}
          decoding="sync"
        />
      </span>
    );
  }
  return look ? <ThemeWindow look={look} /> : null;
}
