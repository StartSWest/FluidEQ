/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type IStudioIdeaCard } from 'common/studioIdeas';
import { useTileSound } from '../../graph/lookTileSound';
import { holdIdeaPainter, paintIdea } from './ideaPainter';
import { createMovingSound, levelsOf, stillSound } from './ideaSound';

/** The moment of the song each picture rests on: a different one for each. */
const RESTS = [3.35, 5.9, 2.2, 4.05];

/**
 * Pixels drawn for each one of the page's, whatever the display: a meter's
 * needle in a picture two fingers wide breaks into dots at one.
 */
const RATIO = 2;

/**
 * An idea, drawn: a still moment of it at rest, and the idea moving with
 * the music - the demo song's, unheard, while none plays - when it is the
 * one tile that plays (`onePlaying.ts`).
 */
export default function IdeaPicture({
  card,
  index,
  playing,
}: {
  card: IStudioIdeaCard;
  index: number;
  playing: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>();
  // Where this computer cannot draw it, its colours stand in for it.
  const [failed, setFailed] = useState(false);
  const sound = useTileSound();
  const soundNow = useRef(sound);
  soundNow.current = sound;

  useEffect(() => holdIdeaPainter(), []);

  useLayoutEffect(() => {
    const element = canvas.current;
    if (!element) {
      return undefined;
    }
    const measure = () => {
      const width = Math.round(element.clientWidth * RATIO);
      const height = Math.round(element.clientHeight * RATIO);
      setSize((was) =>
        was?.width === width && was.height === height ? was : { width, height },
      );
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  // The canvas is only ever resized where it is drawn again at once: a
  // canvas given a size is emptied by it.
  useLayoutEffect(() => {
    const element = canvas.current;
    if (!element || !size || size.width < 1 || size.height < 1) {
      return undefined;
    }
    if (element.width !== size.width || element.height !== size.height) {
      element.width = size.width;
      element.height = size.height;
    }
    const rest = RESTS[index % RESTS.length];
    if (!playing) {
      setFailed(!paintIdea(element, card, stillSound(rest), rest));
      return undefined;
    }
    const move = createMovingSound();
    let frame = 0;
    let from: number | undefined;
    const draw = (now: number) => {
      from ??= now;
      const seconds = rest + (now - from) / 1000;
      const points = soundNow.current?.readFrame()?.points;
      const music = points && points.length > 0 ? levelsOf(points) : undefined;
      if (paintIdea(element, card, move(music, seconds), seconds)) {
        frame = requestAnimationFrame(draw);
      }
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [card, index, playing, size]);

  return (
    <canvas
      ref={canvas}
      className="studio-idea-card__canvas"
      aria-hidden="true"
      style={
        failed
          ? {
              background: `linear-gradient(90deg, ${card.colours.join(', ')})`,
            }
          : { background: card.ground }
      }
    />
  );
}
