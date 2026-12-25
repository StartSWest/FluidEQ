/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later

 * A DSP skin put on from the photo of one of its filters opens the window on
 * that filter (Ivan, 2026-12-25): the DSP page, the Mic page or the Gaming
 * Lab, whichever has it.
 */

import { act, renderHook } from '@testing-library/react';
import { SKIN_PAGES } from 'common/skinPhotos';
import { DSP_OPEN_SECTION_KEY } from 'renderer/dsp/openSection';
import { MIC_STAGES } from 'renderer/mic/MicStageRail';
import { useMicOpenStage } from 'renderer/mic/micOpenStage';
import openSkinPage from 'renderer/store/openSkinPage';
import SKIN_PAGE_NAME from 'renderer/store/skinPageNames';
import {
  announceWorn,
  clearWornArrival,
  subscribeWearPageRequests,
} from 'renderer/store/wornArrival';

const openSection = () => window.localStorage.getItem(DSP_OPEN_SECTION_KEY);
/** The section by the name its drawing has: `deEsser` is `de-esser`. */
const drawnAs = (section: string | null) =>
  section?.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
/** The filter the Mic page opens on, this visit. */
const micOpens = () => {
  const { result, unmount } = renderHook(() => useMicOpenStage());
  const [stage] = result.current;
  unmount();
  return stage;
};

beforeEach(() => {
  window.localStorage.clear();
  act(() => clearWornArrival());
});

describe('the filter in a photo of a DSP skin', () => {
  it('every photo opens the filter it is of', () => {
    const opened = SKIN_PAGES.map((page) => {
      window.localStorage.clear();
      const tab = openSkinPage(page);
      const stage = micOpens();
      return { page, tab, section: drawnAs(openSection()), stage };
    });
    const tabs = opened.map(({ tab }) => tab);
    opened
      .filter(({ tab }) => tab === 'dsp')
      .forEach(({ page, section }) => expect(section).toBe(page));
    opened
      .filter(({ tab }) => tab === 'mic')
      .forEach(({ page, stage }) =>
        expect(MIC_STAGES.find(({ id }) => id === stage)?.labelKey).toBe(
          SKIN_PAGE_NAME[page],
        ),
      );
    expect(tabs.filter((tab) => tab === 'dsp')).toHaveLength(17);
    expect(tabs.filter((tab) => tab === 'mic')).toHaveLength(5);
    expect(SKIN_PAGES[tabs.indexOf('games')]).toBe('footsteps');
  });

  it('the Mic page opens on it once, and on its first filter after that', () => {
    openSkinPage('mic-gate');
    expect(micOpens()).toBe('gate');
    expect(micOpens()).toBe('lowCut');
  });

  it('a skin put on asks for that page; with no photo, the DSP as it was left', () => {
    window.localStorage.setItem(DSP_OPEN_SECTION_KEY, 'maximizer');
    const asked: string[] = [];
    const stop = subscribeWearPageRequests((page) => asked.push(page));
    const skin = { id: 'skin-arcade', kind: 'rack' } as const;
    act(() => announceWorn(skin, 'Arcade'));
    expect(openSection()).toBe('maximizer');
    act(() => announceWorn(skin, 'Arcade', 'de-esser'));
    expect(openSection()).toBe('deEsser');
    act(() => announceWorn(skin, 'Arcade', 'mic-reverb'));
    act(() => announceWorn(skin, 'Arcade', 'footsteps'));
    stop();
    expect(asked).toEqual(['dsp', 'dsp', 'mic', 'games']);
    expect(micOpens()).toBe('reverb');
  });
});
