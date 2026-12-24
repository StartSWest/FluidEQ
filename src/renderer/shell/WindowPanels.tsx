/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import type { TPanelZone } from '../../common/lookPackSheetPanels';
import type { IPlace, TPlacedZone } from './windowGeometry';
import type { IWindowPlaces } from './windowPlaces';

/**
 * THE PANELS A THEME'S WINDOW IS MADE OF (Ivan, 2026-12-24: "algunos temas
 * necesitan mostrar los panels"), each behind its zone, in the material and
 * with the edge, the gap and the corners the worn sheet gives it
 * (`lookPackSheetPanels.ts`, `SheetPanels.scss`).
 *
 * Behind the zones and not on them, so that the theme's drawing lies between
 * the two: its screws, its engraving and its hinges are on the panel, and the
 * window's words on all of it. A card scrolls with its pane, so it wears its
 * panel itself.
 */

const ON_THE_PAGE = ['bar', 'list', 'centre', 'queue'] as const;
const BESIDE_IT = ['title', 'side', 'player'] as const;

const placeStyle = (
  { x, y, w, h }: IPlace,
  from: { x: number; y: number },
): CSSProperties => ({
  left: x - from.x,
  top: y - from.y,
  width: w,
  height: h,
});

/** The queue is of the centre's make, and a piece apart from it. */
const madeAs = (zone: TPlacedZone): TPanelZone =>
  zone === 'queue' ? 'centre' : zone;

const CORNER = { x: 0, y: 0 };

const WindowPanels = ({
  zones: panelled,
  places: { zones, pageBox },
}: {
  zones: readonly TPanelZone[];
  places: IWindowPlaces;
}) => {
  const panelsOf = (
    names: readonly TPlacedZone[],
    from: { x: number; y: number },
  ) =>
    names.flatMap((zone) => {
      const place = zones[zone];
      return place && panelled.includes(madeAs(zone))
        ? [
            <div
              key={zone}
              className="window-panel"
              data-zone={madeAs(zone)}
              style={placeStyle(place, from)}
            />,
          ]
        : [];
    });
  const onThePage = pageBox ? panelsOf(ON_THE_PAGE, pageBox) : [];
  return (
    <>
      {panelsOf(BESIDE_IT, CORNER)}
      {pageBox && onThePage.length > 0 && (
        <div
          className="window-panels__page"
          style={placeStyle(pageBox, CORNER)}
        >
          {onThePage}
        </div>
      )}
    </>
  );
};

export default WindowPanels;
