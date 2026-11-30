/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { act, fireEvent, render } from '@testing-library/react';
import { useRef } from 'react';
import { listenToAmpTouch, tellAmpTouch } from 'renderer/player/ampTuning';
import PlayerTuneCurves from 'renderer/player/PlayerTuneCurves';
import useAmpTouchReport, {
  useAmpPresetReport,
} from 'renderer/player/useAmpTouchReport';

// Ivan, 2026-11-30: "in the amp ui for the moment user is tunning I wanna
// show the curves IN THE GRAHP AND after user dont touch more after 2 secs
// they get hiden again", "also chancing the preset show the curve of the
// presets". The two seconds are a CSS animation jsdom does not run: here its
// end is fired by name, as the browser fires it.
jest.mock('renderer/graph/useResponseCurves', () => ({
  __esModule: true,
  default: () => ({ appliedChartData: [], isPreampLive: false }),
}));
jest.mock('renderer/utils/graphStyle', () => ({
  useHiddenCurves: () => [],
}));

const STAY = 'player-tune-curves-stay';
const layerOf = (container: HTMLElement) =>
  container.querySelector('.player-tune-curves');
const endStay = (container: HTMLElement, animationName = STAY) => {
  const layer = layerOf(container);
  if (!layer) {
    throw new Error('no curves layer');
  }
  // jsdom's events carry no animation name, so it is set on the event itself.
  const event = new Event('animationend', { bubbles: true });
  Object.defineProperty(event, 'animationName', { value: animationName });
  act(() => {
    layer.dispatchEvent(event);
  });
};

describe('the curves over the amp while its sound is tuned', () => {
  it('come on with a touch and leave when their stay ends', () => {
    const { container } = render(<PlayerTuneCurves />);
    expect(layerOf(container)).toBeNull();
    act(() => tellAmpTouch('nudge'));
    expect(layerOf(container)).not.toBeNull();
    // The drawing's own way in ending is not the stay ending.
    endStay(container, 'player-tune-curves-in');
    expect(layerOf(container)).not.toBeNull();
    endStay(container);
    expect(layerOf(container)).toBeNull();
  });

  it('stay while a press is held, and leave after it is let go', () => {
    const { container } = render(<PlayerTuneCurves />);
    act(() => tellAmpTouch('hold'));
    endStay(container);
    expect(layerOf(container)).not.toBeNull();
    act(() => tellAmpTouch('release'));
    endStay(container);
    expect(layerOf(container)).toBeNull();
  });
});

const Section = ({ presetId }: { presetId: string }) => {
  const body = useRef<HTMLDivElement>(null);
  useAmpTouchReport(body);
  useAmpPresetReport(presetId);
  return (
    <div ref={body}>
      <div className="player-bands">
        <div className="player-band">
          <button type="button">preamp fader</button>
        </div>
        <div className="player-bands__faders">
          <button type="button">band</button>
        </div>
      </div>
      <div className="player-tone">
        <div className="tone-knob">
          <button type="button" className="player-tone__auto">
            preamp dial
          </button>
        </div>
        <button type="button">dial</button>
      </div>
      <div className="player-sound__tools">
        <button type="button">tool</button>
      </div>
    </div>
  );
};

describe('what counts as a touch of the amp’s sound', () => {
  const heard: string[] = [];
  let stop: () => void = () => undefined;
  beforeEach(() => {
    heard.length = 0;
    stop = listenToAmpTouch((touch, curve) =>
      heard.push(curve ? `${touch}:${curve}` : touch),
    );
  });
  afterEach(() => stop());

  it('a press on a dial held and let go anywhere, a wheel and a key on it', () => {
    const { getByText } = render(<Section presetId="pop" />);
    fireEvent.pointerDown(getByText('dial'), { button: 0 });
    fireEvent.pointerUp(window);
    fireEvent.wheel(getByText('dial'));
    fireEvent.keyDown(getByText('dial'), { key: 'ArrowUp' });
    fireEvent.keyDown(getByText('dial'), { key: 'Tab' });
    expect(heard).toEqual(['hold:tone', 'release', 'nudge:tone', 'nudge:tone']);
  });

  it('names the curve each control moves', () => {
    const { getByText } = render(<Section presetId="pop" />);
    ['band', 'preamp fader', 'preamp dial'].forEach((name) =>
      fireEvent.wheel(getByText(name)),
    );
    expect(heard).toEqual(['nudge:eq', 'nudge:total', 'nudge:total']);
  });

  it('never the tools under the dials', () => {
    const { getByText } = render(<Section presetId="pop" />);
    fireEvent.pointerDown(getByText('tool'), { button: 0 });
    fireEvent.pointerUp(window);
    fireEvent.wheel(getByText('tool'));
    expect(heard).toEqual([]);
  });

  it('a preset changed, but not the one there at the start', () => {
    const { rerender } = render(<Section presetId="pop" />);
    expect(heard).toEqual([]);
    rerender(<Section presetId="rock" />);
    rerender(<Section presetId="rock" />);
    expect(heard).toEqual(['nudge:voicing']);
  });
});
