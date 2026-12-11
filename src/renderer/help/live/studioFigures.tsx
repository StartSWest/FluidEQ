/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef } from 'react';
import { SILENT_RHYTHM } from 'common/sceneRhythm';
import { NEUTRAL_RESPONSE } from 'common/sceneResponse';
import { SPECTRUM_TEXELS, WAVEFORM_TEXELS } from 'common/sceneUniformContract';
import type { IStudioChat } from 'common/studioChat';
import type { IStudioState } from 'main/ipc/memberScenes';
import PlaceHead from '../../community/PlaceHead';
import type { ISceneFrame } from '../../graph/sceneGl';
import StudioChatThread from '../../studio/chat/StudioChatThread';
import StudioListen from '../../studio/StudioListen';
import StudioMeters from '../../studio/StudioMeters';
import type { TStageHeard } from '../../studio/StudioStage';
import { studioVersionLine } from '../../studio/versionLine';
import { useTranslation } from '../../utils/I18nContext';
import aurora from '../../../../assets/tour/scene-aurora.jpg';
import { PlusTab } from './plusFigures';
import HelpStudioBench, {
  HelpStudioChat,
  HelpStudioStage,
} from './studioBench';

/**
 * The Studio chapter's bench, drawn by the bench's own parts
 * (`helpChapters/plus.ts`) for a made-up member's project, Northern Lake:
 * its project picker, version and ship card, the stage with its reading and
 * controls, the work tabs open on What it hears — the test signals and the
 * meters, given one made-up moment of music — and the chat beside the stage
 * with one exchange in it.
 *
 * The stage plays the scene on the graphics card and the meters follow
 * it; here the stage is the Aurora still the app ships, and the bench and
 * the chat's head and box are `studioBench`'s, around the chat's own thread.
 */

const nothing = () => undefined;

const NOTHING_RESTORED = () =>
  Promise.resolve({ ok: false, reason: 'failed' } as const);

const NAME = 'Northern Lake';
const VERSION = 12;

const STATE: IStudioState = {
  mayAddProject: true,
  projectsRoot: 'FluidEQ Studio',
  projects: [
    {
      id: 'help-northern-lake',
      folderName: 'northern-lake',
      path: 'FluidEQ Studio/northern-lake',
      names: { en: NAME },
    },
  ],
  activeId: 'help-northern-lake',
  look: { version: VERSION, current: true },
};

// Published, and the bench exactly what people have: the calm line.
const LINE = studioVersionLine({
  version: VERSION,
  gallery: { state: 'live', version: VERSION },
  record: { sceneId: 'northern-lake', version: VERSION, unchanged: true },
  standing: undefined,
  inspecting: false,
});

const CHAT: IStudioChat = {
  projectId: 'help-northern-lake',
  busy: false,
  entries: [
    {
      kind: 'me',
      id: 'help-ask',
      text: 'Make the aurora swell with the bass, and let a boat cross the lake now and then.',
    },
    {
      kind: 'claude',
      id: 'help-answer',
      text: 'Done. The aurora now swells with the bass, and a small boat crosses the lake about once a minute.',
      steps: [
        { id: 'help-look', kind: 'look', state: 'done', picture: aurora },
        { id: 'help-read', kind: 'read', file: 'scene.frag', state: 'done' },
        { id: 'help-write', kind: 'write', file: 'scene.frag', state: 'done' },
      ],
      state: 'done',
      version: VERSION,
    },
  ],
};

/** A spectrum that falls off toward the treble, as music's does. */
const spectrumOf = () =>
  Uint8Array.from({ length: SPECTRUM_TEXELS }, (_, texel) =>
    Math.round(
      235 * Math.exp(-texel / 170) + 18 * (1 + Math.sin(texel / 9)) + 8,
    ),
  );

/** One moment of a song, loud and on the beat. */
const MOMENT: ISceneFrame = {
  timeSeconds: 84,
  level: 0.78,
  beat: 0.62,
  bands: [0.82, 0.64, 0.58],
  musicAccent: [0.3, 0.2],
  musicRun: [0.5, 0.4],
  accent: [0.25, 0.15, 0.3],
  fade: 1,
  playing: true,
  spectrum: spectrumOf(),
  waveform: new Uint8Array(WAVEFORM_TEXELS).fill(128),
  params: {},
  rhythm: {
    ...SILENT_RHYTHM,
    tempo: 118,
    confidence: 0.86,
    kick: 0.9,
    snare: 0.2,
    hat: 0.5,
    intensity: 0.66,
    build: 0.35,
    drop: 0.1,
    dropSerial: 3,
    running: true,
  },
  stereo: [0.02, 0.34],
  voice: [0.42, 0.3, 0.2],
};

/** The Studio on a member's project, the chat beside its stage. */
const StudioDrawing = () => {
  const { t } = useTranslation();
  const feed = useRef<TStageHeard | undefined>(undefined);

  // Told about the moment once the meters are listening (their effect runs
  // before this one).
  useEffect(() => {
    feed.current?.(MOMENT, MOMENT, 0.3);
  }, []);

  return (
    <PlusTab shown="studio" height={834}>
      {/* The page's head as StudioPanel draws it: since 2.6 its name is
          read out and never drawn (`PlaceHead`). */}
      <PlaceHead
        title={t('studio.title')}
        description={t('studio.description')}
      />
      <HelpStudioBench
        state={STATE}
        line={LINE}
        stage={<HelpStudioStage still={aurora} />}
        tab="hears"
        work={
          <div className="studio-work__hears">
            <StudioListen signal="live" onSignal={nothing} idle={false} />
            <StudioMeters feed={feed} response={NEUTRAL_RESPONSE} />
          </div>
        }
        chat={
          <HelpStudioChat>
            <StudioChatThread
              chat={CHAT}
              sceneName={NAME}
              version={VERSION}
              onIdea={nothing}
              onCarryOn={nothing}
              onRetry={nothing}
              onRestore={NOTHING_RESTORED}
            />
          </HelpStudioChat>
        }
      />
    </PlusTab>
  );
};

export default StudioDrawing;
