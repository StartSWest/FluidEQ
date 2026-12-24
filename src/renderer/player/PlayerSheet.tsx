/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { flushSync } from 'react-dom';
import type { TPanelZone } from '../../common/lookPackSheetPanels';
import { COMING, useWornDevice } from '../device/wornDevices';
import StillDrawing from '../shell/StillDrawing';
import type { IPlace } from '../shell/windowGeometry';
import { WINDOW_PIECE } from '../shell/windowPlaces';
import { subscribeToPanels, wornPanels } from '../store/wornSheet';
import { watchPlayer, type IPlayerReading } from './playerPlaces';

/**
 * THE COMPACT PLAYER IS ITS OWN WINDOW MADE SMALL (Ivan, 2026-12-24, over
 * four themes side by side with their windows: "sí, haz el ampli así en los 67
 * temas"): the same material under all of it, panels where the window has
 * panels, and the same drawing, told the player's places instead of the
 * window's (`playerPlaces.ts`). Nothing is wider than the player, nothing
 * stands on it or under it, and no wave is drawn at its head: it has the graph.
 *
 * All of it lies behind the player and is drawn again only when something
 * moves. `_miniPlayerSheet.scss` says what gives up its own face to it, and
 * where it is not seen: with no sheet for the window's ink, and in the
 * Backdrop, whose panes are glass over the listener's picture.
 */

type TPlayerZone = 'title' | 'player' | 'bar' | 'centre' | 'list';
const ZONES: readonly TPlayerZone[] = [
  'title',
  'player',
  'bar',
  'centre',
  'list',
];

const placeStyle = ({ x, y, w, h }: IPlace): CSSProperties => ({
  left: x,
  top: y,
  width: w,
  height: h,
});

const Panel = ({
  zone,
  place,
  at = zone,
}: {
  zone: TPanelZone;
  place: IPlace;
  /** Where it stands, when that is not the zone its material is from. */
  at?: string;
}) => (
  <div
    className="player-sheet__panel"
    data-zone={zone}
    data-at={at}
    style={placeStyle(place)}
  />
);

const PlayerSheet = ({
  isFolded,
  onDrawn,
}: {
  isFolded: boolean;
  /** What of the player's own the drawing has drawn in its place. */
  onDrawn: (readings: readonly string[]) => void;
}) => {
  const worn = useWornDevice('theme', WINDOW_PIECE);
  const piece = worn === COMING ? undefined : worn;
  const panels = useSyncExternalStore(subscribeToPanels, wornPanels);
  const isWorn = piece !== undefined || panels.length > 0;
  const [reading, setReading] = useState<IPlayerReading>();
  const layer = useRef<HTMLDivElement>(null);

  // Not in a layout effect: the player's host is put in the document by one of
  // its parent's (`MiniPlayer.tsx`), which runs after this, and nothing had a
  // place yet.
  useEffect(() => {
    const player = layer.current?.parentElement;
    if (!isWorn || !player) {
      return undefined;
    }
    // Painted with the frame it was read in: left to React's own time, the
    // panels came one behind the parts they lie under, 143px off as the list
    // folded. The first is this effect's own, which is before the paint.
    let isUp = false;
    const forget = watchPlayer(player, (next) => {
      if (isUp) {
        flushSync(() => setReading(next));
      } else {
        setReading(next);
      }
    });
    isUp = true;
    return () => {
      forget();
      setReading(undefined);
    };
  }, [isWorn]);

  // Its own line and hand come back with the drawing gone, folded or taken off.
  useEffect(() => () => onDrawn([]), [piece, isFolded, onDrawn]);

  const { places, end, strip } = reading ?? {};
  // The foot closes the player with what its head is made of, or with the
  // transport's where the head keeps its frame's own rail; with the head on
  // the sheet the foot is too, and this one is not seen.
  const endOf = panels.includes('title') ? 'title' : 'player';
  return (
    <div ref={layer} className="player-sheet" aria-hidden="true">
      {places &&
        !isFolded &&
        ZONES.flatMap((zone) => {
          const place = places.zones[zone];
          return place && panels.includes(zone)
            ? [<Panel key={zone} zone={zone} place={place} />]
            : [];
        })}
      {end && !isFolded && panels.includes(endOf) && (
        <Panel zone={endOf} place={end} at="end" />
      )}
      {strip && isFolded && panels.includes('player') && (
        <Panel zone="player" place={strip} at="strip" />
      )}
      {piece && places && !isFolded && (
        <StillDrawing
          piece={piece}
          name={WINDOW_PIECE}
          places={places}
          ratio={places.ratio}
          onShown={onDrawn}
        />
      )}
    </div>
  );
};

export default PlayerSheet;
