/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Every DSP stage's page and the list of what it holds (`stagePlaces.ts`):
 * the two are one, both ways, in the page's own order.
 */

import '@testing-library/jest-dom';
import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import { render } from '@testing-library/react';
import defaultFluidEqContext from '__tests__/utils/mockFluidEqProvider';
import { DSP_DEFAULTS } from 'common/dsp/chain';
import { STAGE_PLACES, type TPlacedStage } from 'common/stagePlaces';
import DspStageCards from 'renderer/dsp/DspStageCards';
import MicCleanerCard from 'renderer/mic/MicCleanerCard';
import MicLevelCard from 'renderer/mic/MicLevelCard';
import MicReverbCard from 'renderer/mic/MicReverbCard';
import { MicGateCard, MicLowCutCard } from 'renderer/mic/MicVoiceCards';
import { VOICE_DEFAULTS } from 'common/dsp/voiceStage';
import { FluidEqProviderWrapper } from 'renderer/utils/FluidEqContext';
import type { IRoomLive } from 'renderer/dsp/useRoomLive';

// The needles follow the live sound, which a test has none of; the page's
// dials are what is asked about here.
jest.mock('renderer/dsp/DspKnobEqNeedles', () => ({
  __esModule: true,
  default: () => null,
}));

const ROOM_LIVE = { state: 'off' } as unknown as IRoomLive;

/** Every place of a stage, in the page's order. */
const placesOf = (stage: TPlacedStage): string[] =>
  Object.entries(STAGE_PLACES[stage]).flatMap(([group, dials]) =>
    (dials as readonly string[]).map((dial) => `${stage}.${group}.${dial}`),
  );

/** The rack's stages; the microphone's own have cards of their own. */
type TRackStage = Exclude<TPlacedStage, `mic${string}`>;

const page = (section: TRackStage) =>
  render(
    <FluidEqProviderWrapper
      value={{ ...defaultFluidEqContext, isEnabled: true }}
    >
      <DspStageCards
        section={section}
        settings={DSP_DEFAULTS}
        onPatch={jest.fn()}
        onCommit={jest.fn()}
        isSystemWide={false}
        roomLive={ROOM_LIVE}
      />
    </FluidEqProviderWrapper>,
  );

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

describe('What a stage’s page holds', () => {
  it.each(WHOLE)(
    '%s: its dials are the list’s, in the list’s order',
    (stage) => {
      const { container } = page(stage);
      expect(placesOn(container)).toEqual(placesOf(stage));
    },
  );

  it.each(MIC)('%s: the same of the microphone’s own cards', (stage, own) => {
    const { container } = render(own);
    expect(placesOn(container)).toEqual(placesOf(stage));
  });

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
});
