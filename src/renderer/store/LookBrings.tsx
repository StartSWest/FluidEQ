/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import { lookPackName, type TLookPackPart } from '../../common/lookPack';
import type { ILookListing } from '../../common/lookStore';
import {
  isThemePieceKind,
  pieceOfTheme,
  themesOfPiece,
} from '../../common/themePieces';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { LookPicture } from './LookParts';
import useShownPreviews from './lookPictureSide';
import { useLookStore } from './lookStoreState';

/** Each part a look brings: its mark and its name. */
const PART: Record<
  TLookPackPart,
  { glyph: TCommunityGlyph; name: TranslationKey }
> = {
  colours: { glyph: 'theme', name: 'lookStore.part.colours' },
  surfaces: { glyph: 'image', name: 'lookStore.part.surfaces' },
  frame: { glyph: 'theme', name: 'lookStore.part.frame' },
  amp: { glyph: 'player', name: 'lookStore.part.amp' },
  rack: { glyph: 'rack', name: 'lookStore.part.rack' },
  knob: { glyph: 'knob', name: 'lookStore.part.knob' },
  slider: { glyph: 'slider', name: 'lookStore.part.slider' },
  pane: { glyph: 'image', name: 'lookStore.part.pane' },
  graph: { glyph: 'graph-style', name: 'lookStore.part.graph' },
  wave: { glyph: 'wave', name: 'lookStore.part.wave' },
  meter: { glyph: 'meter', name: 'lookStore.part.meter' },
  hand: { glyph: 'theme', name: 'lookStore.part.hand' },
  ornaments: { glyph: 'image', name: 'lookStore.part.ornaments' },
  pet: { glyph: 'heart', name: 'lookStore.part.pet' },
};

/** Another look's picture and name, pressed to open its page. */
function LookLink({
  look,
  onOpen,
  children,
}: {
  look: ILookListing;
  onOpen: (id: string) => void;
  children: ReactNode;
}) {
  const { t, locale } = useTranslation();
  const [picture] = useShownPreviews(look);
  return (
    <button
      type="button"
      className="look-brings__part look-brings__part--link"
      aria-label={t('lookStore.open', {
        name: lookPackName(look.names, locale),
      })}
      onClick={() => onOpen(look.id)}
    >
      <span className={`look-brings__thumb look-brings__thumb--${look.kind}`}>
        <LookPicture pack={look.id} preview={picture} fill />
      </span>
      <span className="look-brings__name">{children}</span>
      <svg className="look-brings__go" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M6 3.5 10.5 8 6 12.5" />
      </svg>
    </button>
  );
}

/**
 * What comes in a look of several parts, such as a window theme. A part of the
 * theme that is sold by itself too opens its own page (`themePieces.ts`).
 */
export default function LookBrings({
  look,
  onOpen,
}: {
  look: ILookListing;
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const { listing } = useLookStore();
  const pieceOf = (part: TLookPackPart) =>
    look.kind === 'theme' && isThemePieceKind(part)
      ? listing.find(({ id }) => id === pieceOfTheme(look.id, part))
      : undefined;
  return (
    <div className="look-brings">
      <span className="look-brings__title">{t('lookStore.brings')}</span>
      <ul className="look-brings__parts">
        {look.parts.map((part) => {
          const piece = pieceOf(part);
          return (
            <li key={part}>
              {piece ? (
                <LookLink look={piece} onOpen={onOpen}>
                  {t(PART[part].name)}
                </LookLink>
              ) : (
                <span className="look-brings__part">
                  <Glyph name={PART[part].glyph} />
                  {t(PART[part].name)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The themes a piece is a part of, on its own page. */
export function LookThemes({
  look,
  onOpen,
}: {
  look: ILookListing;
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useTranslation();
  const { listing } = useLookStore();
  const { id, kind } = look;
  const themes = isThemePieceKind(kind)
    ? themesOfPiece(
        id,
        kind,
        listing.filter((each) => each.kind === 'theme'),
      )
    : [];
  if (themes.length === 0) {
    return null;
  }
  return (
    <div className="look-brings">
      <span className="look-brings__title">{t('lookStore.kind.theme')}</span>
      <ul className="look-brings__parts">
        {themes.map((theme) => (
          <li key={theme.id}>
            <LookLink look={theme} onOpen={onOpen}>
              {lookPackName(theme.names, locale)}
            </LookLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
