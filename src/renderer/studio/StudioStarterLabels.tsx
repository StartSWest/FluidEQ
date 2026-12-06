/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, type MutableRefObject } from 'react';
import { useTranslation } from '../utils/I18nContext';
import type { TStageHeard } from './StudioStage';
import type { IStarterPart } from './studioStarterParts';
import '../styles/StudioStarter.scss';

const SIDES: readonly IStarterPart['side'][] = ['left', 'right'];

interface IStudioStarterLabelsProps {
  /** Handed every frame the stage makes, the moment it is made. */
  feed: MutableRefObject<TStageHeard | undefined>;
  /** The starter's parts, as the text on the stage draws them. */
  parts: readonly IStarterPart[];
}

/**
 * Over the starter scene on the stage, while its text is still the
 * starter's: each part named with what it listens to, and a bar moving with
 * that part of the music — the music map, live, on the picture itself
 * rather than in a tab beside it. The bars are written straight from the
 * frame callback, never through React, as the meters are.
 */
export default function StudioStarterLabels({
  feed,
  parts,
}: IStudioStarterLabelsProps) {
  const { t } = useTranslation();
  const bars = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    feed.current = (frame) => {
      parts.forEach((part) => {
        const bar = bars.current.get(part.key);
        if (bar) {
          const value = Math.min(1, Math.max(0, part.value(frame)));
          bar.style.transform = `scaleX(${value})`;
        }
      });
    };
    return () => {
      feed.current = undefined;
    };
  }, [feed, parts]);

  return (
    <div className="studio-starter-labels" aria-hidden="true">
      {/* One box a side, so a short stage can stack each side under its
          own corner's plate: a container query styles what is inside a
          container, never the container itself. */}
      {SIDES.map((side) => (
        <div key={side} className={`studio-starter-labels__side is-${side}`}>
          {parts
            .filter((part) => part.side === side)
            .map((part) => (
              <span
                key={part.key}
                className={`studio-starter-label is-${part.key} is-${part.side} is-${part.row}`}
              >
                <b className="studio-starter-label__name">{t(part.name)}</b>
                <span className="studio-starter-label__does">
                  {t(part.does)}
                </span>
                <span className="studio-starter-label__track">
                  <i
                    ref={(element) => {
                      if (element) {
                        bars.current.set(part.key, element);
                      } else {
                        bars.current.delete(part.key);
                      }
                    }}
                  />
                </span>
              </span>
            ))}
        </div>
      ))}
    </div>
  );
}
