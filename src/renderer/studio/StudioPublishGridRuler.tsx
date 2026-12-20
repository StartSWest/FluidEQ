/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { Fragment, type CSSProperties } from 'react';
import {
  type ICheckingTone,
  type IRulerLines,
  type IRulerStrip,
  type IRulerTone,
} from './publishGridWords';

const placed = (at: number): CSSProperties => ({ left: `${at * 100}%` });

/** Between a tone's line and where it lit, whichever side that is on. */
const missSpan = (at: number, lit: number): CSSProperties => ({
  left: `${Math.min(at, lit) * 100}%`,
  width: `${Math.abs(lit - at) * 100}%`,
});

interface IStudioPublishGridRulerProps {
  lines: IRulerLines;
  /**
   * The judged tones or levels and where they lit; or, while checking, how
   * far it is.
   */
  tones: IRulerTone[] | ICheckingTone[];
  /**
   * The plot's ends past the spectrum, shaded: the scene's own colour where
   * it carries on there, the miss's where it stops short. None on the dB
   * strip, or on a span inside 20 Hz-20 kHz.
   */
  strips?: IRulerStrip[];
}

/**
 * A tone the scene lit nowhere has no place of its own to stand at, so its
 * mark stands hollow on the tone's line rather than vanishing.
 */
const markOf = (lit: number | undefined, ok: boolean) => {
  if (lit === undefined) {
    return 'dark';
  }
  return ok ? 'on' : 'off';
};

const isChecking = (
  tones: IRulerTone[] | ICheckingTone[],
): tones is ICheckingTone[] => tones.some((tone) => 'state' in tone);

/**
 * A strip of the EQ graph's own grid with the check's tones on it, or of the
 * dB scale with its levels: while it runs, each line lights as it is tried
 * and stays lit once done; answered, a mark stands where the scene lit or
 * reached for each - on its line, or off it with the miss drawn between. A
 * picture of what the sentence under it says, so it is hidden from a screen
 * reader.
 */
export default function StudioPublishGridRuler({
  lines,
  tones,
  strips = [],
}: IStudioPublishGridRulerProps) {
  const checking = isChecking(tones);
  return (
    <div
      className={`studio-publish-grid__ruler${checking ? ' is-checking' : ''}`}
      aria-hidden="true"
    >
      <div className="studio-publish-grid__plot">
        {strips.map(({ key, left, right, ok }) => (
          <span
            key={`strip-${key}`}
            className={`studio-publish-grid__strip ${ok ? 'is-on' : 'is-off'}`}
            style={{
              left: `${left * 100}%`,
              width: `${(right - left) * 100}%`,
            }}
          />
        ))}
        {lines.minor.map((at) => (
          <span
            key={`minor-${at}`}
            className="studio-publish-grid__rule is-minor"
            style={placed(at)}
          />
        ))}
        {lines.major.map((at) => (
          <span
            key={`major-${at}`}
            className="studio-publish-grid__rule is-major"
            style={placed(at)}
          />
        ))}
        {checking
          ? tones.map(({ key, at, state }) => (
              <span
                key={key}
                className={`studio-publish-grid__tone is-${state}`}
                style={placed(at)}
              />
            ))
          : tones.map(({ key, at, lit, ok }) => (
              <Fragment key={key}>
                <span
                  className={`studio-publish-grid__tone ${ok ? 'is-on' : 'is-off'}`}
                  style={placed(at)}
                />
                {lit !== undefined && !ok && (
                  <span
                    className="studio-publish-grid__miss"
                    style={missSpan(at, lit)}
                  />
                )}
                <span
                  className={`studio-publish-grid__mark is-${markOf(lit, ok)}`}
                  style={placed(lit ?? at)}
                />
              </Fragment>
            ))}
      </div>
      <div className="studio-publish-grid__names">
        {tones.map(({ key, name, at }) => (
          <span
            key={key}
            className="studio-publish-grid__name"
            style={placed(at)}
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
