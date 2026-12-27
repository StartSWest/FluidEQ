/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What stands behind the amp. Nothing of the pages, which used to sleep
 * there with every node, canvas and theme device kept, and are built again
 * when the amp goes. The side panel's cards still sleep, with what they
 * hold: each reads what it shows from main after it is built, so built
 * again it would come back empty.
 */
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { type ReactNode, useState } from 'react';
import SoundPanel from 'renderer/shell/SoundPanel';
import WorkspacePages from 'renderer/shell/WorkspacePages';

/**
 * Holds a count of its own, so "kept" can be told from "built again".
 *
 * A declaration, which exists before any line of this file runs: the mocks
 * below are made while the two components are being imported.
 */
function mockCounting(name: string) {
  return function Counting({ children }: { children?: ReactNode }) {
    const [presses, setPresses] = useState(0);
    return (
      <div data-testid={name}>
        <button type="button" onClick={() => setPresses(presses + 1)}>
          {`${name} presses ${presses}`}
        </button>
        {children}
      </div>
    );
  };
}

jest.mock('renderer/MainContent', () => mockCounting('eq-page'));
jest.mock('renderer/workspacePages', () => ({
  ConfigPage: { Page: () => <div data-testid="config-page" /> },
  ConvolutionPage: { Page: () => <div data-testid="convolution-page" /> },
  ForumPage: { Page: () => <div data-testid="forum-page" /> },
  GamesPage: { Page: () => <div data-testid="games-page" /> },
  MicPage: { Page: () => <div data-testid="mic-page" /> },
  PlusPage: { Page: () => <div data-testid="plus-page" /> },
  PresetsPage: { Page: () => <div data-testid="presets-page" /> },
  SharePage: { Page: () => <div data-testid="share-page" /> },
}));
jest.mock('renderer/shell/ShellPanes', () => ({
  DspPage: () => <div data-testid="dsp-page" />,
}));
jest.mock('renderer/eq/useShapingLayers', () => () => new Set());
jest.mock('renderer/components/FluidEngineLabel', () => () => null);
jest.mock('renderer/components/ListenedLatency', () => () => null);
jest.mock('renderer/components/WorkspaceSectionTabs', () => () => null);
jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('renderer/components/DriverPicker', () => () => (
  <div data-testid="driver" />
));
jest.mock('renderer/components/eqMode/EqModeCard', () => () => (
  <div data-testid="eq-mode" />
));
jest.mock('renderer/DeviceProfiles', () => ({
  __esModule: true,
  default: mockCounting('outputs'),
}));
jest.mock('renderer/ExtraOutputs', () => () => (
  <div data-testid="second-output" />
));
jest.mock('renderer/PresetsBar', () => () => <div data-testid="presets-bar" />);
jest.mock('renderer/components/AutoEqMovedNote', () => () => null);
jest.mock('renderer/shell/SoundPanelMeter', () => () => null);
// The "Dress your FluidEQ" panel is its own business, and none of it is open.
jest.mock('renderer/dress/DressKey', () => () => null);
jest.mock('renderer/dress/DressStage', () => () => null);
jest.mock('renderer/dress/DressPanel', () => ({
  __esModule: true,
  default: () => null,
  DressHead: () => null,
}));
jest.mock('renderer/dress/dressView', () => ({
  useDressView: () => undefined,
}));
jest.mock('renderer/utils/equalizerApi', () => ({
  createPreset: jest.fn(),
  deletePreset: jest.fn(),
  getPresetListFromFiles: jest.fn(),
  loadPreset: jest.fn(),
  renamePreset: jest.fn(),
  savePreset: jest.fn(),
}));

const pages = (isBehindAmp: boolean, activeTab: 'eq' | 'dsp' = 'eq') => (
  <WorkspacePages
    activeTab={activeTab}
    isBehindAmp={isBehindAmp}
    isEqReachingSound
    isGraphFirst
    isRuleArriving={false}
    eqGroupPills={null}
    onEqPillApproach={jest.fn()}
    onOpenEngineDialog={jest.fn()}
    onSignIn={jest.fn()}
    onShowGalleryGraph={jest.fn()}
  />
);

const panel = (behindAmp: 'hidden' | 'visible') => (
  <SoundPanel
    panelRef={{ current: null }}
    isDrawerOpen={false}
    isShown
    isSliding={false}
    onToggle={jest.fn()}
    behindAmp={behindAmp}
    engine={null}
    isNoticeHidden={false}
    onConfigureApo={jest.fn()}
    onAttachFluidEngine={jest.fn()}
  />
);

describe('the pages', () => {
  it('are not built behind the amp, and are built again when it goes', async () => {
    const view = render(pages(false));
    fireEvent.click(
      await screen.findByRole('button', { name: 'eq-page presses 0' }),
    );
    expect(
      screen.getByRole('button', { name: 'eq-page presses 1' }),
    ).toBeInTheDocument();
    view.rerender(pages(true));
    expect(view.container).toBeEmptyDOMElement();
    view.rerender(pages(false));
    // Built again, as a tab switch builds it: its own count starts over.
    expect(
      await screen.findByRole('button', { name: 'eq-page presses 0' }),
    ).toBeInTheDocument();
    view.rerender(pages(false, 'dsp'));
    expect(await screen.findByTestId('dsp-page')).toBeInTheDocument();
  });
});

describe('the side panel', () => {
  it('keeps its cards asleep behind the amp, with what they hold', () => {
    const view = render(panel('visible'));
    fireEvent.click(screen.getByRole('button', { name: 'outputs presses 0' }));
    view.rerender(panel('hidden'));
    // Still in the page, out of sight, where a page is gone altogether.
    expect(screen.getByTestId('outputs')).not.toBeVisible();
    expect(screen.getByTestId('presets-bar')).not.toBeVisible();
    expect(screen.getByTestId('driver')).not.toBeVisible();
    // The second output plays its mirror through the amp: awake.
    expect(screen.getByTestId('second-output')).toBeVisible();
    view.rerender(panel('visible'));
    // Woken, not built again: the outputs card never comes back empty.
    expect(screen.getByTestId('outputs')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'outputs presses 1' }),
    ).toBeInTheDocument();
  });
});
