/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The DSP page keeping still while the engine talks to it.
 *
 * The host publishes its meters a hundred times a second. The whole page used
 * to subscribe to the Master's headroom meter, and the Normalizer and Denoise
 * pages to their own meters, at the top: measured in the running window at
 * 90 to 100 renders a second on every page, and on the Normalizer, Denoise
 * and Master pages every dial and switch redrawn with each one to move a few
 * numbers. Share Audio did the same to the whole page four times a second,
 * because the page read the full session value for its role alone.
 *
 * Nothing on screen shows a render that changed nothing, so the renders are
 * counted: the rail stands for the page (it redraws exactly when the page
 * does), and the dials for the processor that is open.
 */

import '@testing-library/jest-dom';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import defaultFluidEqContext from '__tests__/utils/mockFluidEqProvider';
import type { IAudioEngineStatus } from '../../../common/audioEngine';
import { DSP_DEFAULTS, IDspSettings } from '../../../common/dsp/chain';
import {
  claimPlayback,
  stopAllPlayback,
} from '../../../renderer/audio/playbackOwner';
import DspPanel from '../../../renderer/dsp/DspPanel';
import { DSP_OPEN_SECTION_KEY } from '../../../renderer/dsp/openSection';
import {
  clearDspAnalysers,
  IDspDenoiseMeter,
  IDspHeadroomMeter,
  IDspNormalizerMeter,
  readDspDenoiseMeter,
  readDspHeadroomMeter,
  readDspNormalizerMeter,
  setDspAnalyser,
  setDspDenoiseMeter,
  setDspHeadroomMeter,
  setDspNativeState,
  setDspNormalizerMeter,
  setDspSampleRate,
} from '../../../renderer/dsp/store';
import RemoteAudioContext, {
  RemoteAudioReceivingContext,
} from '../../../renderer/remoteAudio/remoteAudioValueContext';
import type { IRemoteAudioValue } from '../../../renderer/remoteAudio/remoteAudioState';
import {
  remoteAudioLink,
  remoteAudioValue,
} from '../../utils/remoteAudioValue';
import { getAudioEngineStatus } from '../../../renderer/utils/audioEngineApi';
import { FluidEqProviderWrapper } from '../../../renderer/utils/FluidEqContext';
import {
  refreshAudioEngineStatus,
  resetAudioEngineStatus,
} from '../../../renderer/utils/useAudioEngineStatus';

const mockRenders = { rail: 0, dials: 0 };

jest.mock('../../../renderer/dsp/DspSideTabs', () => {
  const { createElement } = jest.requireActual('react');
  const actual = jest.requireActual('../../../renderer/dsp/DspSideTabs');
  return {
    __esModule: true,
    default: (props: object) => {
      mockRenders.rail += 1;
      return createElement(actual.default, props);
    },
  };
});

jest.mock('../../../renderer/dsp/DspControls', () => {
  const { createElement } = jest.requireActual('react');
  const actual = jest.requireActual('../../../renderer/dsp/DspControls');
  return {
    ...actual,
    Dial: (props: object) => {
      mockRenders.dials += 1;
      return createElement(actual.Dial, props);
    },
  };
});

jest.mock('../../../renderer/utils/audioEngineApi', () => ({
  ...jest.requireActual('../../../renderer/utils/audioEngineApi'),
  getAudioEngineStatus: jest.fn(),
}));

const APO_STATUS: IAudioEngineStatus = {
  engine: 'apo',
  apo: { installed: true },
  fluid: { installed: false, endpoints: [] },
  fluidSupported: true,
  fluidUpdateReady: false,
};

const LINKED: IRemoteAudioValue = remoteAudioValue({
  phase: 'ready',
  links: [remoteAudioLink({ receiving: true })],
  sending: true,
});

let idleHeadroom: IDspHeadroomMeter;
let idleNormalizer: IDspNormalizerMeter;
let idleDenoise: IDspDenoiseMeter;
let setRemote: (next: IRemoteAudioValue) => void = () => undefined;
let setReceiving: (next: boolean) => void = () => undefined;

/**
 * Share Audio's two contexts as its provider supplies them, with a way to
 * change either without re-rendering what is inside — which is the case
 * that matters: a provider whose value moves while its children stay put.
 */
function RemoteAudioHarness({ children }: { children: ReactNode }) {
  const [value, setValue] = useState(LINKED);
  const [receiving, setReceivingState] = useState(true);
  setRemote = setValue;
  setReceiving = setReceivingState;
  return (
    <RemoteAudioContext.Provider value={value}>
      <RemoteAudioReceivingContext.Provider value={receiving}>
        {children}
      </RemoteAudioReceivingContext.Provider>
    </RemoteAudioContext.Provider>
  );
}

const renderPanel = (settings: IDspSettings = DSP_DEFAULTS) => {
  // The shell's own question, asked once at launch (`AppContent`): the page
  // reads that answer and asks main nothing itself.
  refreshAudioEngineStatus();
  return render(
    <RemoteAudioHarness>
      <FluidEqProviderWrapper
        value={{ ...defaultFluidEqContext, isEnabled: true }}
      >
        <DspPanel
          settings={settings}
          onChange={() => undefined}
          onCommit={() => undefined}
          engineState="running"
        />
      </FluidEqProviderWrapper>
    </RemoteAudioHarness>,
  );
};

/** Twenty updates, each a new object, as the engine or the session sends them. */
/** Music passing: the figures beside a meter are written by its own frames. */
const playMusic = () =>
  act(() =>
    setDspAnalyser('eq', {
      frequencyBinCount: 1024,
      getFloatFrequencyData: (bins) => bins.fill(-120),
    }),
  );

const hostFrames = (publish: (frame: number) => void) => {
  for (let frame = 1; frame <= 20; frame += 1) {
    act(() => publish(frame));
  }
};

beforeAll(() => {
  idleHeadroom = readDspHeadroomMeter();
  idleNormalizer = readDspNormalizerMeter();
  idleDenoise = readDspDenoiseMeter();
});

beforeEach(() => {
  resetAudioEngineStatus();
  // The page opens where it was last left, which is a per-machine preference
  // and not what any of these cases is about: without this, a case that opens
  // a processor decides which card the next one renders.
  window.localStorage.removeItem(DSP_OPEN_SECTION_KEY);
  jest.mocked(getAudioEngineStatus).mockResolvedValue(APO_STATUS);
  act(() => {
    claimPlayback('library');
    setDspNativeState('engaged');
  });
});

afterEach(() =>
  act(() => {
    clearDspAnalysers();
    setDspHeadroomMeter(idleHeadroom);
    setDspNormalizerMeter(idleNormalizer);
    setDspDenoiseMeter(idleDenoise);
    stopAllPlayback();
    setDspNativeState('idle');
  }),
);

describe('the DSP page while the engine publishes meters', () => {
  it('does not redraw for the headroom meter on a page that does not show it', async () => {
    renderPanel();
    await screen.findByText(/played from Library only/i);
    const before = mockRenders.rail;

    hostFrames((frame) =>
      setDspHeadroomMeter({
        gainReductionDb: -frame / 10,
        inputTruePeakDb: -6,
      }),
    );
    expect(mockRenders.rail).toBe(before);

    // POSITIVE CONTROL: something the page does show still redraws it.
    act(() => setDspSampleRate(44_100));
    expect(mockRenders.rail).toBeGreaterThan(before);
  });

  it('updates the Master readouts without redrawing its dials', async () => {
    renderPanel();
    await screen.findByText(/played from Library only/i);
    fireEvent.click(screen.getByRole('button', { name: /^Master$/i }));
    const { rail } = mockRenders;
    const { dials } = mockRenders;

    hostFrames((frame) =>
      setDspHeadroomMeter({
        gainReductionDb: -frame / 10,
        inputTruePeakDb: -6,
      }),
    );

    // The chip moves in half-decibel steps, so twenty frames stepping by a
    // tenth land it on 1.6 (see `dspMasterGraphHold.test.tsx`).
    expect(
      screen.getByText(/Peak controlled · 1\.6 dB gain reduction/),
    ).toBeInTheDocument();
    expect(mockRenders.dials).toBe(dials);
    expect(mockRenders.rail).toBe(rail);
  });

  it('moves the Normalizer meter without redrawing its dials', async () => {
    const { container } = renderPanel();
    await screen.findByText(/played from Library only/i);
    const { dials } = mockRenders;

    playMusic();
    hostFrames((frame) =>
      setDspNormalizerMeter({
        ...idleNormalizer,
        inputPeaks: [0.5, 0.5],
        outputPeaks: [0.4, 0.4],
        appliedGainDb: frame / 10,
      }),
    );

    // One figure a quarter of a second (`steadyReading.ts`).
    await waitFor(() =>
      expect(
        container.querySelector('.dsp-normalizer-live .dsp-band-spec'),
      ).toHaveTextContent('2.0 dB'),
    );
    expect(mockRenders.dials).toBe(dials);
  });

  it('moves the Denoise readings without redrawing its dials', async () => {
    renderPanel({
      ...DSP_DEFAULTS,
      denoise: { ...DSP_DEFAULTS.denoise, enabled: true },
    });
    await screen.findByText(/played from Library only/i);
    fireEvent.click(screen.getByRole('button', { name: /^Denoise$/i }));
    const { dials } = mockRenders;

    playMusic();
    hostFrames((frame) =>
      setDspDenoiseMeter({ ...idleDenoise, reductionDb: -frame / 5 }),
    );

    expect(await screen.findByText('-4.0 dB')).toBeInTheDocument();
    expect(mockRenders.dials).toBe(dials);

    // POSITIVE CONTROL: the one change the page's controls depend on does
    // redraw it — the Voice module becoming usable.
    act(() =>
      setDspDenoiseMeter({ ...readDspDenoiseMeter(), voiceModelLoaded: true }),
    );
    expect(mockRenders.dials).toBeGreaterThan(dials);
  });
});

describe('the DSP page while Share Audio is linked', () => {
  it('does not redraw for network samples, only when receiving changes', async () => {
    renderPanel();
    await screen.findByText(/played from Library only/i);
    const before = mockRenders.rail;

    // A fresh value for every sample, the way the provider builds one.
    hostFrames(() => setRemote({ ...LINKED, networkStats: [] }));
    expect(mockRenders.rail).toBe(before);

    act(() => setReceiving(false));
    expect(mockRenders.rail).toBeGreaterThan(before);
  });
});

describe('the DSP page opened again and again', () => {
  // Ivan, 2026-12-16: "each time i open dsp page is even worse". Whatever
  // the page puts in the document while open, it takes away when it closes:
  // opening it a fourth time draws what the first did and leaves the same
  // document behind.
  it('draws the same page and leaves the same document behind each time', async () => {
    const opened: {
      head: number;
      page: number;
      stage: string;
      left: number;
    }[] = [];
    for (let time = 0; time < 4; time += 1) {
      const page = renderPanel();
      // eslint-disable-next-line no-await-in-loop -- each opening waits for the page to settle before the next
      await screen.findByText(/played from Library only/i);
      const head = document.head.childElementCount;
      const drawn = page.container.getElementsByTagName('*').length;
      const stage = page.container.querySelector('.dsp-stage')?.className ?? '';
      page.unmount();
      opened.push({
        head,
        page: drawn,
        stage,
        // What the page left in the document once closed: nothing but the
        // empty holders the test renders into.
        left:
          document.body.getElementsByTagName('*').length -
          document.body.childElementCount,
      });
    }
    // POSITIVE CONTROL: an open page is drawn at all, its stage with it.
    expect(opened[0].page).toBeGreaterThan(50);
    expect(opened[0].stage).toContain('dsp-stage');
    opened.slice(1).forEach((time) => expect(time).toEqual(opened[0]));
    expect(opened[0].left).toBe(0);
  });
});
