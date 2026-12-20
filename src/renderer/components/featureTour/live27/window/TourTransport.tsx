/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { CSSProperties } from 'react';
import LibraryCoverArt from '../../../../library/LibraryCoverArt';
import {
  formatDuration,
  TransportIcon,
} from '../../../../library/player/NowPlayingBar';
import type { HELP_RECORD_SONGS } from '../../../../help/live/libraryFigureData';
import '../../../../styles/NowPlayingBar.scss';

/** The bar's height at the window's foot (`$now-playing-bar-height`). */
export const TRANSPORT_HEIGHT = 74;

const KEYS_BEFORE = ['previous', 'back5'] as const;
const KEYS_AFTER = ['forward5', 'next', 'stop'] as const;
const TOGGLES = ['favorite', 'shuffle', 'repeat'] as const;
/** How far into the song the picture stands. */
const SHARE = 0.28;

/**
 * The transport at the window's foot, playing a made-up song: the bar's own
 * markup (`NowPlayingBar`), which hangs itself off the real window's foot
 * and drives the listener's own player.
 */
export default function TourTransport({
  song,
}: {
  song: (typeof HELP_RECORD_SONGS)[number];
}) {
  const length = song.durationMs ?? 0;
  return (
    <div className="now-playing-bar tour-window__transport">
      <div className="now-playing-bar__track">
        <button type="button" className="now-playing-bar__reveal">
          <LibraryCoverArt src={song.cover} label={song.title} size="row" />
          <span className="now-playing-bar__meta">
            <span className="now-playing-bar__title">{song.title}</span>
            <span className="now-playing-bar__artist">{song.artist}</span>
            <span className="now-playing-bar__format">
              FLAC · <b className="now-playing-bar__measure">44.1 kHz</b>
            </span>
          </span>
        </button>
      </div>
      <div className="now-playing-bar__deck">
        <div className="now-playing-bar__buttons">
          <div className="now-playing-bar__flank now-playing-bar__flank--start">
            {KEYS_BEFORE.map((name) => (
              <button
                key={name}
                type="button"
                className="now-playing-bar__control"
              >
                <TransportIcon name={name} />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="now-playing-bar__control now-playing-bar__play is-playing"
          >
            <TransportIcon name="pause" />
          </button>
          <div className="now-playing-bar__flank now-playing-bar__flank--end">
            {KEYS_AFTER.map((name) => (
              <button
                key={name}
                type="button"
                className="now-playing-bar__control"
              >
                <TransportIcon name={name} />
              </button>
            ))}
          </div>
        </div>
        <div className="now-playing-bar__position">
          <time className="now-playing-bar__time">
            {formatDuration(length * SHARE)}
          </time>
          <input
            type="range"
            className="now-playing-bar__seek"
            min={0}
            max={1}
            step={0.01}
            value={SHARE}
            readOnly
            style={
              { '--now-playing-progress': `${SHARE * 100}%` } as CSSProperties
            }
          />
          <time className="now-playing-bar__time">
            {formatDuration(length)}
          </time>
        </div>
      </div>
      <div className="now-playing-bar__aside">
        <div className="now-playing-bar__secondary">
          {TOGGLES.map((name) => (
            <button
              key={name}
              type="button"
              className="now-playing-bar__toggle"
            >
              <TransportIcon name={name} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
