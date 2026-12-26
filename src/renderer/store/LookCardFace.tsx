/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { format } from 'd3';
import type { ILookListing } from '../../common/lookStore';
import type { TSkinPage } from '../../common/skinPhotos';
import { MAX_GAIN, MIN_GAIN } from '../../common/constants';
import {
  DEFAULT_GRAPH_FREQUENCY_RANGE,
  GRAPH_FREQUENCY_SPANS,
} from '../graph/graphFrequencyRanges';
import useShownPreviews from './lookPictureSide';
import { LookPicture } from './LookParts';
import { hasSkinPhotos, SkinCardReel } from './SkinReel';
import { useOnePlaying } from '../utils/onePlaying';

/*
 * A look's card picture, framed as the thing it is, so a theme, a graph
 * style, a knob, a slider and a DSP skin read apart before a word is read
 * (Ivan, 2026-12-14: "make those cards distinctive ... what is a theme or a
 * slider or a knob"). He chose each shape from drawn options: a knob alone on
 * its round plate and a slider's handles up close (option B, the same day,
 * over the channel strip that held five too small to see), the theme's player
 * standing over its window, the graph style on an analyser's screen, a DSP
 * skin bolted in a rack bay showing its dark and its light window at once.
 * Every frame's size comes from the card, never from the picture, so nothing
 * moves when a picture arrives.
 */

interface IFaceProps {
  look: ILookListing;
}

/** A theme's hero: its window and its player, each cut out and framed on its own. */
function ThemeFace({ look }: IFaceProps) {
  // A theme lists its hero first, then its DSP picture; neither has a side.
  const [hero] = useShownPreviews(look);
  return (
    <span className="look-face look-face--theme">
      <LookPicture
        pack={look.id}
        preview={hero}
        className="look-face__ground"
        fill
      />
      <span className="look-face__window">
        <LookPicture pack={look.id} preview={hero} fill />
      </span>
      <span className="look-face__player">
        <LookPicture pack={look.id} preview={hero} fill />
      </span>
    </span>
  );
}

/** Where a frequency sits across the EQ's plot, 0 to 100. */
const [PLOT_LOW, PLOT_HIGH] =
  GRAPH_FREQUENCY_SPANS[DEFAULT_GRAPH_FREQUENCY_RANGE];
const acrossPlot = (hertz: number) =>
  (100 * Math.log10(hertz / PLOT_LOW)) / Math.log10(PLOT_HIGH / PLOT_LOW);
/** Where a gain sits down the plot, 0 at the top. */
const downPlot = (gain: number) =>
  (100 * (MAX_GAIN - gain)) / (MAX_GAIN - MIN_GAIN);

const HERTZ_RULES = [100, 1000, 10000];
const HERTZ_LABELS = [30, ...HERTZ_RULES];
const GAINS = [MAX_GAIN, 0, MIN_GAIN];
const hertzText = format('~s');
const gainText = (gain: number) => (gain === 0 ? '0' : format('+')(gain));

/** A graph style on an analyser's screen, its scale on the plate round it. */
function GraphFace({ look }: IFaceProps) {
  const [picture] = useShownPreviews(look);
  return (
    <span className="look-face look-face--graph">
      <span className="look-face__screen">
        <LookPicture pack={look.id} preview={picture} fill />
        {HERTZ_RULES.map((hertz) => (
          <span
            key={hertz}
            className="look-face__rule look-face__rule--across"
            style={{ left: `${acrossPlot(hertz)}%` }}
          />
        ))}
        {GAINS.map((gain) => (
          <span
            key={gain}
            className="look-face__rule look-face__rule--down"
            style={{ top: `${downPlot(gain)}%` }}
          />
        ))}
      </span>
      <span className="look-face__gains" aria-hidden="true">
        {GAINS.map((gain) => (
          <span key={gain} style={{ top: `${downPlot(gain)}%` }}>
            {gainText(gain)}
          </span>
        ))}
      </span>
      <span className="look-face__hertz" aria-hidden="true">
        {HERTZ_LABELS.map((hertz) => (
          <span key={hertz} style={{ left: `${acrossPlot(hertz)}%` }}>
            {hertzText(hertz)}
          </span>
        ))}
      </span>
      <span className="look-face__lamp" />
    </span>
  );
}

/** A knob alone, cut round out of its picture with its own ring and scale. */
function KnobFace({ look }: IFaceProps) {
  const [picture] = useShownPreviews(look);
  return (
    <span className="look-face look-face--knob">
      <span className="look-face__dial">
        <span className="look-face__round">
          <LookPicture pack={look.id} preview={picture} fill />
        </span>
      </span>
    </span>
  );
}

/** A slider's handles up close: three, the middle one on the card's centre. */
function SliderFace({ look }: IFaceProps) {
  const [picture] = useShownPreviews(look);
  return (
    <span className="look-face look-face--slider">
      <LookPicture pack={look.id} preview={picture} fill />
    </span>
  );
}

/**
 * A top wave in the title bar's own pane: a strip across the card's middle,
 * its scale's two rules above and below, as the wave stands between the
 * window's tabs. The Store's wave pictures are shot at the pane's shape, four
 * times as wide as tall, and fill the strip.
 */
function WaveFace({ look }: IFaceProps) {
  const [picture] = useShownPreviews(look);
  return (
    <span className="look-face look-face--wave">
      <span className="look-face__pane">
        <LookPicture pack={look.id} preview={picture} fill />
      </span>
    </span>
  );
}

/**
 * An output meter standing in the side bar's column: the meter's picture
 * upright in the card's middle, on the column's plate. Its pictures are shot
 * at the meter's own shape, two and a half times as tall as wide.
 */
function MeterFace({ look }: IFaceProps) {
  const [picture] = useShownPreviews(look);
  return (
    <span className="look-face look-face--meter">
      <span className="look-face__column">
        <LookPicture pack={look.id} preview={picture} fill />
      </span>
    </span>
  );
}

/** A rack ear: the unit's metal tab and its two screws. */
function RackEar() {
  return (
    <span className="look-face__ear">
      <span className="look-face__screw" />
      <span className="look-face__screw" />
    </span>
  );
}

/** Which window each half of a skin's front was drawn on. */
function SideMark({ side }: { side: 'dark' | 'light' }) {
  return (
    <span className={`look-face__mark look-face__mark--${side}`}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        {side === 'dark' ? (
          <path d="M16.5 12.2A7 7 0 1 1 7.8 3.5a5.6 5.6 0 0 0 8.7 8.7z" />
        ) : (
          <>
            <circle cx="10" cy="10" r="3.4" />
            <path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4" />
          </>
        )}
      </svg>
    </span>
  );
}

interface IRackFaceProps {
  look: ILookListing;
  /** Its card is pointed at, or the keyboard is on it. */
  attention?: boolean;
  /** Its keys are pointed at: a skin's photos wait. */
  held?: boolean;
  /** The filter in a skin's photo now (`SkinCardReel`). */
  onPhoto?: (page: TSkinPage | undefined) => void;
}

/**
 * A DSP skin bolted in a rack bay, its front cut on a slant: as it dresses a
 * dark window, and past the seam as it dresses a light one. A skin with a
 * photo of every filter stands whole in the bay, and while its card is
 * pointed at the photos go by.
 */
function RackFace({ look, attention, held, onPhoto }: IRackFaceProps) {
  const [shown] = useShownPreviews(look);
  const isReel = hasSkinPhotos(look);
  const playing = useOnePlaying(attention === true && isReel);
  const dark = look.previews.find((preview) => preview.side === 'dark');
  const light = look.previews.find((preview) => preview.side === 'light');
  const both = dark !== undefined && light !== undefined;
  return (
    <span className="look-face look-face--rack">
      <span className="look-face__rail" />
      <span className="look-face__bay">
        <span className="look-face__blank" />
        <span
          className={`look-face__unit${isReel ? ' look-face__unit--photo' : ''}`}
        >
          <RackEar />
          <span className="look-face__front">
            <LookPicture pack={look.id} preview={dark ?? shown} fill />
            {playing && (
              <SkinCardReel look={look} held={held} onPhoto={onPhoto} />
            )}
            {both && (
              <>
                <LookPicture
                  pack={look.id}
                  preview={light}
                  className="look-face__light-half"
                  fill
                />
                <span className="look-face__seam" />
                <SideMark side="dark" />
                <SideMark side="light" />
              </>
            )}
          </span>
          <RackEar />
        </span>
        <span className="look-face__blank" />
      </span>
      <span className="look-face__rail" />
    </span>
  );
}

/** One of the account's looks a newer FluidEQ draws: its picture as it is. */
function PlainFace({ look }: IFaceProps) {
  const [picture] = useShownPreviews(look);
  return <LookPicture pack={look.id} preview={picture} fill />;
}

/** A look's card picture in the shape of its kind. */
export default function LookCardFace({
  look,
  attention,
  held,
  onPhoto,
}: IRackFaceProps) {
  switch (look.kind) {
    case 'theme':
      return <ThemeFace look={look} />;
    case 'graph':
      return <GraphFace look={look} />;
    case 'knob':
      return <KnobFace look={look} />;
    case 'slider':
      return <SliderFace look={look} />;
    case 'wave':
      return <WaveFace look={look} />;
    case 'meter':
      return <MeterFace look={look} />;
    case 'rack':
      return (
        <RackFace
          look={look}
          attention={attention}
          held={held}
          onPhoto={onPhoto}
        />
      );
    default:
      return <PlainFace look={look} />;
  }
}
