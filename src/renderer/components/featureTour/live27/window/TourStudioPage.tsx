/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { CSSProperties, ReactNode } from 'react';
import type { IStudioState } from '../../../../../main/ipc/memberScenes';
import Glyph from '../../../../community/Glyph';
import HelpStudioBench, {
  HelpStudioStage,
} from '../../../../help/live/studioBench';
import type { ILibraryRailWidth } from '../../../../library/LibraryRailSplitter';
import { AI_CHANGES } from '../../../../studio/aiIdeas';
import StudioChatThread from '../../../../studio/chat/StudioChatThread';
import { studioVersionLine } from '../../../../studio/versionLine';
import { useTranslation } from '../../../../utils/I18nContext';
import StudioRail from '../../../../widgets/StudioRail';
import TourWindow, { TOUR_COLUMN } from './TourWindow';
import '../../../../styles/CommunityRail.scss';
import '../../../../styles/Community.scss';

const nothing = () => undefined;

const RAIL: ILibraryRailWidth = {
  width: 208,
  isResizing: false,
  storageKey: '',
  setWidth: nothing,
  setIsResizing: nothing,
};

/** The tab's places, as `CommunityPanel` lists them: listed here because
 * that panel opens What's New, which is what draws this. */
const PLACES = [
  ['looks', 'plus.visualizers.title'],
  ['studio', 'studio.title'],
  ['lighting', 'lighting.title'],
] as const;

/**
 * Twenty-three made-up projects in a member's Studio folder, in the folder's
 * order: "3 of 23" between the arrows.
 */
const NAMES = [
  'Amber Fields',
  'Blue Hour',
  'Neon Skyline',
  'Northern Lights',
  'Glass Towers',
  'Harbour Lights',
  'Ice Caves',
  'Jade Garden',
  'Kite Festival',
  'Lantern Bay',
  'Midnight Rail',
  'Neon Rain',
  'Orchid',
  'Paper Moon',
  'Quiet Dunes',
  'Rooftops',
  'Salt Flats',
  'Tidal Pool',
  'Under the Pier',
  'Velvet Sky',
  'Wild Meadow',
  'Xylophone',
  'Zenith',
];
const idOf = (name: string) =>
  `tour-${name.toLowerCase().replace(/\s+/g, '-')}`;
const VERSION = 3;

const stateAt = (project: number): IStudioState => ({
  mayAddProject: true,
  projectsRoot: 'FluidEQ Studio',
  projects: NAMES.map((name, at) => ({
    id: idOf(name),
    folderName: idOf(name),
    // The folder's order is the path's: numbered so it is the list's.
    path: `FluidEQ Studio/${String(at).padStart(2, '0')}-${idOf(name)}`,
    names: { en: name },
  })),
  activeId: idOf(NAMES[project]),
  look: { version: VERSION, current: true },
});

const LINE = studioVersionLine({
  version: VERSION,
  gallery: { state: 'live', version: VERSION },
  record: { sceneId: 'neon-skyline', version: VERSION, unchanged: true },
  standing: undefined,
  inspecting: false,
});

const NOTHING_RESTORED = () =>
  Promise.resolve({ ok: false, reason: 'failed' } as const);

/** The chat with nothing said in it yet: its welcome, and what to start
 * from. */
export const TourStudioWelcome = ({ project = 2 }: { project?: number }) => (
  <StudioChatThread
    chat={undefined}
    sceneName={NAMES[project]}
    changes={AI_CHANGES}
    onIdea={nothing}
    onCarryOn={nothing}
    onRetry={nothing}
    onRestore={NOTHING_RESTORED}
  />
);

/**
 * The Scenes tab on the Studio, a made-up member's project on its bench:
 * the tab's rail, and the bench Help draws (`studioBench`).
 */
export default function TourStudioPage({
  project = 2,
  still,
  tab,
  work,
  chat,
  chatWidth = 400,
  over,
}: {
  /** Which of the projects is on the bench, counted from 0. */
  project?: number;
  still: string;
  /** The work tab open under the stage, and what it shows. */
  tab: 'tune' | 'code' | 'drawing' | 'hears';
  work: ReactNode;
  chat: ReactNode;
  /** How wide the chat's column has been dragged. */
  chatWidth?: number;
  /** What hangs over the window. */
  over?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <TourWindow place="community" over={over}>
      <div
        className="tour-window__whole"
        style={
          {
            height: TOUR_COLUMN.height - 2,
            '--studio-chat-width': `${chatWidth}px`,
          } as CSSProperties
        }
      >
        <div className="workspace-tab-panel workspace-tab-panel--community">
          <div className="community community--plus">
            <StudioRail
              rail={RAIL}
              isPinned
              onPinnedChange={nothing}
              heading={t('tabs.plus')}
            >
              <nav className="community__rail">
                <div className="community__channels">
                  {PLACES.map(([glyph, name]) => (
                    <button
                      key={glyph}
                      type="button"
                      className={`community__channel${glyph === 'studio' ? ' is-active' : ''}`}
                    >
                      <span className="community__channel-mark">
                        <Glyph name={glyph} />
                      </span>
                      <span className="community__channel-text studio-rail__word">
                        <span className="community__channel-name">
                          {t(name)}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </nav>
            </StudioRail>
            <section className="community__main">
              <HelpStudioBench
                state={stateAt(project)}
                line={LINE}
                stage={<HelpStudioStage still={still} />}
                tab={tab}
                work={work}
                chat={chat}
              />
            </section>
          </div>
        </div>
      </div>
    </TourWindow>
  );
}
