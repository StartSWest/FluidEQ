/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ComponentProps, ReactNode } from 'react';
import type { IVoicingSettings } from '../../../../../common/constants';
import helpEqState from '../../../../help/live/helpEqState';
import {
  HELP_PLAYING,
  HELP_RECORD,
  HELP_RECORD_SONGS,
} from '../../../../help/live/libraryFigureData';
import { LibraryShell, RecordHero } from '../../../../help/live/libraryFigures';
import RecordTable from '../../../../help/live/libraryRecordTable';
import type { ITuneDustSource } from '../../../../soundChat/tuneDust';
import { FluidEqProviderWrapper } from '../../../../utils/FluidEqContext';
import TourGraphCard, { type TCardTab } from './TourGraphCard';
import { TOUR_PANE } from './TourPane';
import TourTransport, { TRANSPORT_HEIGHT } from './TourTransport';
import TourWindow, { TOUR_COLUMN } from './TourWindow';

const VALUE = helpEqState();
/** The graph's card under the page, where it is out. */
const GRAPH = 262;

/** The song at `index` of the made-up record, the second where none is. */
const songAt = (index: number) => HELP_RECORD_SONGS[index] ?? HELP_PLAYING;

/**
 * The Library with a made-up record open on its songs, one of them playing
 * in the transport at the window's foot; the graph's card under it and a
 * pane beside the two, where a walk has them out. `menu` is what hangs over
 * the window.
 */
export default function TourLibraryPage({
  plays,
  preset,
  menu,
  songs,
  graph,
  pane,
  tune,
}: {
  /** Which of the record's songs plays, counted from 0. */
  plays: number;
  /** The preset playing, by name, over the title bar's meter. */
  preset: string;
  menu?: ReactNode;
  /** Every song in place of the record: their table, and Up next beside it. */
  songs?: { table: ReactNode; side: ReactNode };
  /**
   * The graph's card under the page: what its graph draws besides the bands,
   * or the open tab and what it shows.
   */
  graph?: {
    voicing?: IVoicingSettings;
    dust?: ITuneDustSource;
    tab?: TCardTab;
    body?: ReactNode;
  };
  pane?: ReactNode;
  /** Smart EQ's key in the page's bar: its pane out, and it at work. */
  tune?: ComponentProps<typeof LibraryShell>['tune'];
}) {
  const song = songAt(plays);
  const width = TOUR_COLUMN.width - 2 - (pane ? TOUR_PANE : 0);
  return (
    <FluidEqProviderWrapper value={VALUE}>
      <TourWindow
        place="library"
        preset={preset}
        transport={<TourTransport song={song} />}
        over={menu}
      >
        <div className="tour-window__library" style={{ width }}>
          <LibraryShell
            tune={tune}
            browseMode={songs ? 'song' : 'album'}
            viewMode="list"
            record={
              songs ? undefined : { kind: 'album', name: HELP_RECORD.title }
            }
            side={songs && { kind: 'upNext', pane: songs.side }}
            height={
              TOUR_COLUMN.height - 2 - TRANSPORT_HEIGHT - (graph ? GRAPH : 0)
            }
          >
            {songs?.table ?? (
              <div className="library-detail">
                <RecordHero />
                <RecordTable playingId={song.id} />
              </div>
            )}
          </LibraryShell>
        </div>
        {graph && (
          <TourGraphCard
            width={width}
            height={GRAPH}
            preset={preset}
            voicing={graph.voicing}
            dust={graph.dust}
            tab={graph.tab}
          >
            {graph.body}
          </TourGraphCard>
        )}
        {pane}
      </TourWindow>
    </FluidEqProviderWrapper>
  );
}
