/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type IStudioIdeaCard } from 'common/studioIdeas';
import { useAnalysisTap } from '../../audio/LiveAudioContext';
import { useTileSound } from '../../graph/lookTileSound';
import { createIdeaEar, pretendFrame } from './ideaFrames';
import { buildIdea, holdIdeaPainter, paintIdea } from './ideaPainter';

/** The moment of the made-up song each picture rests on: a different one for each. */
const RESTS = [3.35, 5.9, 2.2, 4.05];

/**
 * A still is the last of a second and a half of frames: what a scene eases
 * - its slow spectrum, its light - has eased by then, as it has on screen.
 */
const WARM_STEPS = 12;
const WARM_STEP_S = 0.125;

/**
 * Pixels drawn for each one of the page's, whatever the display: a line in a
 * picture two fingers wide breaks into dots at one.
 */
const RATIO = 2;

/**
 * An idea, drawn by the scene engine's own program (`ideaPainter.ts`): a
 * still moment of it at rest, and the idea moving with the music when it is
 * the one tile that plays (`onePlaying.ts`). An idea with no picture - one
 * saved before ideas were written - or one this computer cannot draw shows
 * its colours instead.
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
  const { source } = card;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>();
  // Undefined while its picture is being built.
  const [built, setBuilt] = useState<boolean>();
  const [failed, setFailed] = useState(false);
  const sound = useTileSound();
  const soundNow = useRef(sound);
  soundNow.current = sound;
  // The tiles' own music when they have a stand-in for it, the capture's
  // otherwise: where the engine's ear listens while this one plays.
  const captureTap = useAnalysisTap();
  const tap = sound?.tap ?? captureTap;

  useEffect(() => holdIdeaPainter(), []);

  useEffect(() => {
    if (!source) {
      setBuilt(false);
      return undefined;
    }
    let current = true;
    setBuilt(undefined);
    const build = async () => {
      const ok = await buildIdea(source);
      if (current) {
        setBuilt(ok);
      }
    };
    build().catch(() => current && setBuilt(false));
    return () => {
      current = false;
    };
  }, [source]);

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
    if (
      !element ||
      !source ||
      !built ||
      !size ||
      size.width < 1 ||
      size.height < 1
    ) {
      return undefined;
    }
    if (element.width !== size.width || element.height !== size.height) {
      element.width = size.width;
      element.height = size.height;
    }
    const rest = RESTS[index % RESTS.length];
    if (!playing) {
      let drawn = true;
      for (let step = WARM_STEPS; step >= 0; step -= 1) {
        drawn =
          paintIdea(
            element,
            source,
            pretendFrame(rest - step * WARM_STEP_S, WARM_STEP_S * 1000),
          ) && drawn;
      }
      setFailed(!drawn);
      return undefined;
    }
    const ear = tap ? createIdeaEar(tap) : undefined;
    let frame = 0;
    let from: number | undefined;
    let last: number | undefined;
    const draw = (now: number) => {
      from ??= now;
      const seconds = rest + (now - from) / 1000;
      const deltaMs = last === undefined ? 1000 / 60 : now - last;
      last = now;
      const live = soundNow.current?.readFrame();
      const scene =
        ear && live && live.points.length > 0
          ? ear.frame(live, seconds, deltaMs)
          : pretendFrame(seconds, deltaMs);
      if (paintIdea(element, source, scene)) {
        frame = requestAnimationFrame(draw);
      } else {
        setFailed(true);
      }
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      ear?.stop();
    };
  }, [source, built, index, playing, size, tap]);

  const plain = built === false || failed;
  return (
    <canvas
      ref={canvas}
      className="studio-idea-card__canvas"
      aria-hidden="true"
      style={
        plain
          ? {
              background: `linear-gradient(120deg, ${card.colours.join(', ')})`,
            }
          : undefined
      }
    />
  );
}
