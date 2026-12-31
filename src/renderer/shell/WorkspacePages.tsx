/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { Suspense, useState, type ReactNode, type SyntheticEvent } from 'react';
import { EqRowSlotContext } from '../eq/eqRowSlot';
import FluidEngineLabel from '../components/FluidEngineLabel';
import ListenedLatency from '../components/ListenedLatency';
import WorkspaceSectionTabs from '../components/WorkspaceSectionTabs';
import useShapingLayers from '../eq/useShapingLayers';
import MainContent from '../MainContent';
import { useTranslation } from '../utils/I18nContext';
import {
  ConfigPage,
  ConvolutionPage,
  ForumPage,
  GamesPage,
  MicPage,
  PlusPage,
  PresetsPage,
  SharePage,
} from '../workspacePages';
import { resolveWorkspaceTab, type TWorkspaceTab } from '../workspaceTabs';
import { DspPage } from './ShellPanes';
import MenuIcon from '../icons/MenuIcon';
import { StillComing } from './appSettled';
import {
  EQ_GROUP_ICONS,
  EQ_GROUP_LABEL_KEYS,
  EQ_GROUP_TABS,
  isEqGroupTab,
} from './workspaceGroups';

/**
 * The engine's name, Game mode and the delay, held together: over a scene,
 * one flat crystal with all three always shown (Ivan, 2026-11-19, round 3 of
 * the graph's options; `EngineStrip.scss`). It folded down to the delay
 * once, and opened under the pointer: "se expande y apesta".
 */
const EngineChip = ({ children }: { children: ReactNode }) => (
  <span className="eq-engine-chip">{children}</span>
);

/**
 * The equaliser's five as pills.
 *
 * Inside the page rather than above it, and pills rather than tabs: the
 * strip is where the app's five places are chosen, and a second row of
 * tab-shaped things under it would read as eight tabs in two rows — which
 * is the arrangement this split exists to undo. Built once by the shell and
 * placed by each panel, because they are five separate pages and a row that
 * is part of the page has to be inside it.
 */
export const EqGroupPills = ({
  activeTab,
  onSelect,
  isEngineOnOutput,
  isPartlyOff,
}: {
  activeTab: TWorkspaceTab;
  onSelect: (tab: TWorkspaceTab) => void;
  isEngineOnOutput: boolean | undefined;
  /** Part of the engine failing on the output being listened to. */
  isPartlyOff: boolean;
}) => {
  const { t } = useTranslation();
  // The pages whose layer shapes what is heard now wear a lamp (Ivan,
  // 2026-12-18: "do it also for corrections and convolution").
  const shaping = useShapingLayers();
  const SHAPED_BY: Partial<Record<string, string>> = {
    presets: 'headphone',
    convolution: 'convolution',
  };
  return (
    <WorkspaceSectionTabs
      label={t('tabs.eq')}
      activeId={activeTab}
      tabs={EQ_GROUP_TABS.map((tab) => {
        const group = tab as keyof typeof EQ_GROUP_LABEL_KEYS;
        const layer = SHAPED_BY[tab];
        return {
          id: tab,
          label: t(EQ_GROUP_LABEL_KEYS[group]),
          icon: <MenuIcon name={EQ_GROUP_ICONS[group]} />,
          isShaping: layer !== undefined && shaping.has(layer),
          shapingLabel: t('eq.tabs.shaping'),
        };
      })}
      onSelect={(id) => {
        const next = resolveWorkspaceTab(id);
        if (next) {
          onSelect(next);
        }
      }}
    >
      <EngineChip>
        <FluidEngineLabel
          isEngineOnOutput={isEngineOnOutput}
          isPartlyOff={isPartlyOff}
        />
        {/* The Bands page's Game mode and the path's delay, next to the
            engine's name they belong to (Ivan, 2026-09-27: "put game engine
            next to fluid engine on the top menu right"), the graph above the
            bands or not. */}
        {activeTab === 'eq' && <ListenedLatency />}
      </EngineChip>
    </WorkspaceSectionTabs>
  );
};

/**
 * The page of an equaliser panel, scrolling inside it, and above it on the
 * EQ page the place its tab row stands, outside the scroll (`eqRowSlot.ts`).
 */
const EqPanelPages = ({ activeTab }: { activeTab: TWorkspaceTab }) => {
  const [rowSlot, setRowSlot] = useState<HTMLDivElement | null>(null);
  return (
    <EqRowSlotContext.Provider value={rowSlot}>
      {activeTab === 'eq' && (
        <div ref={setRowSlot} className="workspace-tab-panel__row" />
      )}
      <div key={activeTab} className="workspace-tab-panel__scroll">
        {/* Only met by a page drawn before its code arrived,
          which `selectTopWorkspaceTab` never does: the pills
          stay, and the page follows a moment later. */}
        <Suspense fallback={<StillComing />}>
          {activeTab === 'eq' && <MainContent />}
          {activeTab === 'presets' && <PresetsPage.Page />}
          {activeTab === 'convolution' && <ConvolutionPage.Page />}
          {activeTab === 'config' && <ConfigPage.Page />}
        </Suspense>
      </div>
    </EqRowSlotContext.Provider>
  );
};

export interface IWorkspacePagesProps {
  activeTab: TWorkspaceTab;
  /** The window is the amp: no page is built behind it. */
  isBehindAmp: boolean;
  /** Whether a band can be heard; the EQ pages dim when it cannot. */
  isEqReachingSound: boolean;
  /** The EQ pages' pills stand above the graph rather than in the page. */
  isGraphFirst: boolean;
  /** The pills came into the page from the head, whose rule fades in
   * (`useSectionRuleFade`). */
  isRuleArriving: boolean;
  /** The equaliser's section pills, built once by the shell. */
  eqGroupPills: ReactNode;
  onEqPillApproach: (event: SyntheticEvent<HTMLElement>) => void;
  onOpenEngineDialog: () => void;
  /** Plus asks the account panel to open on its first page. */
  onSignIn: () => void;
  /** Plus asks for the graph to be shown with the gallery's scene on it. */
  onShowGalleryGraph: () => void;
}

/**
 * The pages, none of them built behind the amp. Each is unmounted by an
 * ordinary tab switch already, so nothing is lost with one that an open tab
 * elsewhere would not lose. The players are not in here: they are the sound.
 */
const WorkspacePages = ({
  activeTab,
  isBehindAmp,
  isEqReachingSound,
  isGraphFirst,
  isRuleArriving,
  eqGroupPills,
  onEqPillApproach,
  onOpenEngineDialog,
  onSignIn,
  onShowGalleryGraph,
}: IWorkspacePagesProps) =>
  isBehindAmp ? null : (
    <>
      {isEqGroupTab(activeTab) && (
        // The shared header must outlive section changes: remounting
        // the engine label briefly hid it while status loaded and
        // restarted its rainbow animation. Only the scroll content is
        // keyed.
        <div
          key="eq-workspace"
          className={`workspace-tab-panel workspace-tab-panel--${activeTab}${!isEqReachingSound ? ' is-engine-disabled' : ''}${isRuleArriving ? ' is-rule-arriving' : ''}`}
          aria-disabled={
            activeTab === 'config' ? undefined : !isEqReachingSound
          }
          onPointerOver={onEqPillApproach}
          onFocus={onEqPillApproach}
        >
          {!isGraphFirst && eqGroupPills}
          <EqPanelPages activeTab={activeTab} />
        </div>
      )}
      {/* A place of its own beside the equaliser: each game's whole sound is
      tuned here, the rack's stages included (Ivan, 2026-11-02). Not inert
      with the equaliser off, like the DSP page beside it: a game's sound is
      kept and put on whether or not the equaliser is switched on. */}
      {activeTab === 'games' && (
        <div
          key={activeTab}
          className="workspace-tab-panel workspace-tab-panel--games"
        >
          <div className="workspace-tab-panel__scroll">
            <Suspense fallback={<StillComing />}>
              <GamesPage.Page />
            </Suspense>
          </div>
        </div>
      )}
      {/* Each microphone's own sound, beside Share Audio: the two places
      about what other people hear (Ivan, 2026-11-20). Not inert with the
      equaliser off: a mic's sound is its own. */}
      {activeTab === 'mic' && (
        <div
          key={activeTab}
          className="workspace-tab-panel workspace-tab-panel--mic"
        >
          <div className="workspace-tab-panel__scroll">
            <Suspense fallback={<StillComing />}>
              <MicPage.Page />
            </Suspense>
          </div>
        </div>
      )}
      {/* No engine-disabled state, and that is not an oversight. The
      panels above are inert with the equaliser off because they
      only write APO's config. This one is a Web Audio graph on
      FluidEQ's own player — APO is not in its path at all, so it
      works exactly the same either way, and greying it out would
      be a lie. */}
      {activeTab === 'dsp' && (
        <div
          key={activeTab}
          className="workspace-tab-panel workspace-tab-panel--dsp"
        >
          <div className="workspace-tab-panel__scroll">
            <Suspense fallback={<StillComing />}>
              <DspPage onOpenEngineDialog={onOpenEngineDialog} />
            </Suspense>
          </div>
        </div>
      )}
      {activeTab === 'share' && (
        <div
          key={activeTab}
          className="workspace-tab-panel workspace-tab-panel--share"
        >
          <div className="workspace-tab-panel__scroll">
            <Suspense fallback={<StillComing />}>
              <SharePage.Page />
            </Suspense>
          </div>
        </div>
      )}
      {activeTab === 'community' && (
        // No `__scroll` wrapper: the gallery, the board and the
        // Studio each scroll inside themselves beside a rail that
        // stays put.
        <div
          key={activeTab}
          className="workspace-tab-panel workspace-tab-panel--community"
        >
          <Suspense fallback={<StillComing />}>
            <PlusPage.Page
              onSignIn={onSignIn}
              onShowGraph={onShowGalleryGraph}
            />
          </Suspense>
        </div>
      )}
      {activeTab === 'forum' && (
        // Like Plus: the list and the thread scroll inside
        // themselves, so the panel does not.
        <div
          key={activeTab}
          className="workspace-tab-panel workspace-tab-panel--forum"
        >
          <Suspense fallback={<StillComing />}>
            <ForumPage.Page />
          </Suspense>
        </div>
      )}
    </>
  );

export default WorkspacePages;
