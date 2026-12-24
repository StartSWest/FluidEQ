/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Every DSP stage's page and the list of what it holds (`stagePlaces.ts`):
 * the two are one, both ways, in the page's own order. And the page under a
 * skin's arrangement (`lookPackLayout.ts`): the same dials in the same order,
 * with the same names, ranges and keys, whatever draws them.
 */

import '@testing-library/jest-dom';
import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import { act, fireEvent, render, within } from '@testing-library/react';
import defaultFluidEqContext from '__tests__/utils/mockFluidEqProvider';
import { DSP_DEFAULTS, IDspSettings } from 'common/dsp/chain';
import type { IRackLayout } from 'common/lookPackLayout';
import {
  isPlacedStage,
  placesOf,
  STAGE_PLACES,
  type TPlacedStage,
} from 'common/stagePlaces';
import DspStageCards from 'renderer/dsp/DspStageCards';
import { ArrangedStages } from 'renderer/dsp/stageLayout';
import MicCleanerCard from 'renderer/mic/MicCleanerCard';
import MicLevelCard from 'renderer/mic/MicLevelCard';
import MicReverbCard from 'renderer/mic/MicReverbCard';
import { MicGateCard, MicLowCutCard } from 'renderer/mic/MicVoiceCards';
import { VOICE_DEFAULTS } from 'common/dsp/voiceStage';
import {
  keepOwnStageLayout,
  setWornStageLayout,
} from 'renderer/store/wornStageLayout';
import { FluidEqProviderWrapper } from 'renderer/utils/FluidEqContext';
import type { IRoomLive } from 'renderer/dsp/useRoomLive';

// The needles follow the live sound, which a test has none of; the page's
// dials are what is asked about here.
jest.mock('renderer/dsp/DspKnobEqNeedles', () => ({
  __esModule: true,
  default: () => null,
}));

const ROOM_LIVE = { state: 'off' } as unknown as IRoomLive;

const onPatch = jest.fn();

/** The rack's stages; the microphone's own have cards of their own. */
type TRackStage = Exclude<TPlacedStage, `mic${string}`>;

/** A page where stages are edited, or a figure that draws one elsewhere. */
const card = (section: TRackStage, settings: IDspSettings = DSP_DEFAULTS) => (
  <FluidEqProviderWrapper value={{ ...defaultFluidEqContext, isEnabled: true }}>
    <DspStageCards
      section={section}
      settings={settings}
      onPatch={onPatch}
      onCommit={jest.fn()}
      isSystemWide={false}
      roomLive={ROOM_LIVE}
    />
  </FluidEqProviderWrapper>
);

const page = (section: TRackStage, settings?: IDspSettings) =>
  render(<ArrangedStages>{card(section, settings)}</ArrangedStages>);

const placesOn = (container: HTMLElement) =>
  [...container.querySelectorAll('[data-place]')].map((dial) =>
    dial.getAttribute('data-place'),
  );

/** The pages that show every dial they have at once. */
const WHOLE: TRackStage[] = [
  'normalizer',
  'denoise',
  'deEsser',
  'dialogue',
  'exciter',
  'bassForge',
  'knobEq',
  'bassPunch',
  'dimension',
  'dynamics',
  'maximizer',
  'master',
  'crossfade',
  'footsteps',
];

const nothing = jest.fn();
const unheard = { current: undefined };

/** The microphone's own cards, by their stage's name. */
const MIC: [TPlacedStage, React.ReactElement][] = [
  [
    'micLowCut',
    <MicLowCutCard
      key="low-cut"
      voice={VOICE_DEFAULTS}
      kept={undefined}
      live={false}
      onPatch={nothing}
      onCommit={nothing}
      onSwitch={nothing}
    />,
  ],
  [
    'micGate',
    <MicGateCard
      key="gate"
      voice={VOICE_DEFAULTS}
      latest={unheard}
      live={false}
      onPatch={nothing}
      onCommit={nothing}
    />,
  ],
  [
    'micLevel',
    <MicLevelCard
      key="level"
      voice={VOICE_DEFAULTS}
      latest={unheard}
      live={false}
      onPatch={nothing}
      onCommit={nothing}
    />,
  ],
  [
    'micCleaner',
    <MicCleanerCard
      key="cleaner"
      settings={DSP_DEFAULTS}
      latest={unheard}
      live={false}
      onPatch={nothing}
      onCommit={nothing}
    />,
  ],
  [
    'micReverb',
    <MicReverbCard
      key="reverb"
      reverb={undefined}
      latest={unheard}
      onPatch={nothing}
      onCommit={nothing}
    />,
  ],
];

const DESK: IRackLayout = {
  plan: 'strips',
  lead: { as: 'fader', size: 1.4 },
  trims: { size: 0.7 },
};

beforeEach(() => {
  onPatch.mockClear();
});

afterEach(() => {
  act(() => {
    setWornStageLayout(undefined);
    keepOwnStageLayout(false);
  });
});

describe('What a stage’s page holds', () => {
  it.each(WHOLE)(
    '%s: its dials are the list’s, in the list’s order',
    (stage) => {
      const { container } = page(stage);
      expect(placesOn(container)).toEqual(placesOf(stage));
    },
  );

  it.each(MIC)(
    '%s: the same of the microphone’s own cards, arranged as the rack’s are',
    (stage, own) => {
      const { container } = render(<ArrangedStages>{own}</ArrangedStages>);
      expect(placesOn(container)).toEqual(placesOf(stage));
      expect(container.querySelector('[data-plan]')).toBeNull();
      act(() => setWornStageLayout(DESK));
      expect(container.querySelector('.dsp-card')).toHaveAttribute(
        'data-plan',
        'strips',
      );
      expect(placesOn(container)).toEqual(placesOf(stage));
    },
  );

  it('every place in the list is on some page, the ones a page shows by turns included', () => {
    const folder = path.join(process.cwd(), 'src/renderer/dsp');
    const sources = readdirSync(folder)
      .filter((name) => name.endsWith('.tsx'))
      .map((name) => readFileSync(path.join(folder, name), 'utf8'))
      .join('\n');
    const said = new Set(
      [...sources.matchAll(/place="([^"]+)"/g)].map(([, place]) => place),
    );
    const byTurns = (Object.keys(STAGE_PLACES) as TPlacedStage[])
      .filter(
        (stage) =>
          !WHOLE.some((name) => name === stage) &&
          !MIC.some(([name]) => name === stage),
      )
      .flatMap(placesOf);
    expect(byTurns.filter((place) => !said.has(place))).toEqual([]);
  });

  it('has one main dial at most in a group', () => {
    Object.values(STAGE_PLACES)
      .flatMap(
        ({ groups }) => groups as readonly { dials: readonly object[] }[],
      )
      .forEach(({ dials }) => {
        expect(dials.filter((dial) => 'lead' in dial).length).toBeLessThan(2);
      });
  });

  it('knows a stage from a name that is none', () => {
    expect(isPlacedStage('exciter')).toBe(true);
    expect(isPlacedStage('toString')).toBe(false);
  });
});

describe('What is laid over a card', () => {
  /**
   * jsdom lays nothing out: each module where its place in the page says, and
   * everything else with no size, as jsdom has it.
   */
  const laidOut = () =>
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function rect(this: HTMLElement) {
        const at = [...document.querySelectorAll('.dsp-band')].indexOf(this);
        const [left, width, height] = at < 0 ? [0, 0, 0] : [at * 180, 170, 300];
        const box = {
          x: left,
          y: 0,
          left,
          top: 0,
          width,
          height,
          right: left + width,
          bottom: height,
        };
        return { ...box, toJSON: () => box };
      });

  it('hangs the cables on a page opened with them, and none on a page with no path', () => {
    const rects = laidOut();
    act(() =>
      setWornStageLayout({
        plan: 'panels',
        cables: { colours: ['#e5333f', '#2b67d8'], sag: 0.4 },
      }),
    );
    // Opened with the skin already on: the card's body is not there yet when
    // its children are first laid.
    const opened = page('exciter');
    expect(
      opened.container.querySelectorAll('.stage-cables .is-cable'),
    ).toHaveLength(STAGE_PLACES.exciter.flow.length);
    opened.unmount();
    const other = page('maximizer');
    expect(other.container.querySelector('.stage-cables')).toBeNull();
    rects.mockRestore();
  });
});

describe('A page under a skin’s arrangement', () => {
  it('is what it always was with none', () => {
    const { container } = page('exciter');
    expect(container.querySelector('[data-plan]')).toBeNull();
    expect(container.querySelector('.knob--track')).toBeNull();
  });

  it('keeps every dial, its name, its range and its place in the page', () => {
    const before = page('exciter');
    const told = (root: HTMLElement) =>
      within(root)
        .getAllByRole('slider')
        .map((dial) => [
          dial.getAttribute('aria-label'),
          dial.getAttribute('aria-valuemin'),
          dial.getAttribute('aria-valuemax'),
          dial.getAttribute('aria-valuetext'),
        ]);
    const own = told(before.container);
    act(() => setWornStageLayout(DESK));
    expect(before.container.querySelector('#dsp-exciter')).toHaveAttribute(
      'data-plan',
      'strips',
    );
    expect(told(before.container)).toEqual(own);
    expect(placesOn(before.container)).toEqual(placesOf('exciter'));
  });

  it('draws the main dials as faders and leaves the others knobs', () => {
    act(() => setWornStageLayout(DESK));
    const { container } = page('exciter');
    const dials = [...container.querySelectorAll('[data-place]')];
    dials.forEach((dial) => {
      expect(dial.querySelector('.knob--fader') !== null).toBe(
        dial.getAttribute('data-role') === 'lead',
      );
    });
  });

  it('turns a fader by its keys as the knob it stands for', () => {
    act(() => setWornStageLayout(DESK));
    const { container } = page('exciter', {
      ...DSP_DEFAULTS,
      exciter: { ...DSP_DEFAULTS.exciter, enabled: true },
    });
    const fader = container.querySelector<HTMLInputElement>(
      '[data-place="exciter.low.mix"] input[type="range"]',
    );
    if (!fader) {
      throw new Error('No fader for the low band’s amount');
    }
    fireEvent.keyDown(fader, { key: 'End' });
    expect(onPatch.mock.lastCall?.[0].exciter.bands[0].mix).toBe(1);
  });

  it('leaves the dials of a page worked by its picture as knobs', () => {
    act(() => setWornStageLayout(DESK));
    const { container } = page('room');
    expect(container.querySelector('#dsp-room')).toHaveAttribute(
      'data-plan',
      'strips',
    );
    expect(container.querySelector('.knob--track')).toBeNull();
  });

  it('sets the Equaliser out as groups, its band’s Gain the main one', () => {
    act(() => setWornStageLayout(DESK));
    const { container } = page('eq');
    const groups = container.querySelectorAll('.dsp-eq-modules > .dsp-band');
    expect(groups).toHaveLength(4);
    expect(
      container.querySelector('[data-place="eq.band.gain"] .knob--fader'),
    ).not.toBeNull();
    // Each dial once: the page's own row is not there as well.
    expect(container.querySelector('.dsp-eq-strip')).toBeNull();
    expect(container.querySelectorAll('[data-place^="eq."]')).toHaveLength(9);
  });

  it('is not drawn in Help’s or What’s New’s figures of the same card', () => {
    act(() => setWornStageLayout(DESK));
    const { container } = render(card('exciter'));
    expect(container.querySelector('#dsp-exciter')).not.toBeNull();
    expect(container.querySelector('[data-plan]')).toBeNull();
    expect(container.querySelector('.knob--track')).toBeNull();
  });

  it('stands aside for a listener who keeps FluidEQ’s own', () => {
    act(() => {
      setWornStageLayout(DESK);
      keepOwnStageLayout(true);
    });
    const { container } = page('exciter');
    expect(container.querySelector('[data-plan]')).toBeNull();
  });
});
