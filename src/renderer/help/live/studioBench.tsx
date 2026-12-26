/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import type { IStudioState } from 'main/ipc/memberScenes';
import Glyph from '../../community/Glyph';
import StudioProjects from '../../studio/StudioProjects';
import StudioShipCard from '../../studio/StudioShipCard';
import StudioStageArea from '../../studio/StudioStageArea';
import StudioStageControls from '../../studio/StudioStageControls';
import StudioStageReading from '../../studio/StudioStageReading';
import StudioVersionLine from '../../studio/StudioVersionLine';
import StudioWorkTabs from '../../studio/StudioWorkTabs';
import type { studioVersionLine } from '../../studio/versionLine';
import { useTranslation } from '../../utils/I18nContext';
import { EffortDots, ModelPick } from './chatBoxFigures';
import '../../styles/Studio.scss';
import '../../styles/StudioStage.scss';
import '../../styles/StudioMaker.scss';
import '../../styles/StudioWork.scss';
import '../../styles/StudioChat.scss';
import '../../styles/StudioChatAdd.scss';

/**
 * The Studio's bench as its page lays it out, drawn by the bench's own parts
 * for a made-up member's project: what Help's chapter (`studioFigures`) and
 * What's New's walks draw theirs of.
 *
 * In a module of its own, apart from the Scenes tab around it: that tab's
 * rail opens the scenes' own What's New, and a slide that drew it would be
 * importing itself.
 */

const nothing = () => undefined;

const WORK_TABS = [
  ['tune', 'studio.work.tune'],
  ['code', 'studio.code.title'],
  ['drawing', 'studio.performance.title'],
  ['hears', 'studio.meters.title'],
] as const;

/** The stage on a still, where the app plays the scene on the graphics card,
 * with its reading and its plate of controls. */
export const HelpStudioStage = ({ still }: { still: string }) => {
  const { t } = useTranslation();
  const reading = useRef<HTMLSpanElement>(null);
  // Written where the stage writes it.
  useEffect(() => {
    if (reading.current) {
      reading.current.textContent = t('studio.cost.reading', {
        ms: '1.4',
        fps: '60',
        size: '100',
      });
    }
  }, [t]);
  return (
    <div className="studio-stage__well">
      <div className="studio-stage studio-stage--graph">
        <div className="studio-stage__screen">
          <div
            className="studio-stage__canvas"
            style={{ width: '100%', height: '100%' }}
          >
            <img
              src={still}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        </div>
        <div className="studio-stage__bar">
          <StudioStageReading
            cost="studio.cost.full"
            percent={100}
            readingRef={reading}
          />
          <StudioStageControls
            isFullscreen={false}
            onFullscreen={nothing}
            preview="stage"
            onPreview={nothing}
            hasPlayerParts={false}
            onPlayerParts={nothing}
          />
        </div>
      </div>
    </div>
  );
};

/** The Studio's chat: its head, `children` as its conversation, its box. */
export const HelpStudioChat = ({
  typed = '',
  children,
}: {
  /** What is written in the box. */
  typed?: string;
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <section className="studio-chat">
      <header className="studio-chat__head">
        <span className="studio-chat__lamp is-ready" aria-hidden="true" />
        <span className="studio-chat__who">
          <span className="studio-chat__name">{t('studioChat.title')}</span>
          <button type="button" className="studio-chat__where">
            {t('studioChat.wherePlan', { plan: 'Pro' })}
          </button>
        </span>
        <button
          type="button"
          className="studio-chat__icon"
          aria-label={t('studioChat.past.title')}
        >
          <Glyph name="history" />
        </button>
        <button
          type="button"
          className="studio-chat__icon"
          aria-label={t('studioChat.new')}
        >
          <Glyph name="plus" />
        </button>
      </header>
      {children}
      <form className="studio-chat__composer">
        <div className="studio-chat__box">
          <textarea
            aria-label={t('studioChat.label')}
            rows={2}
            readOnly
            value={typed}
            placeholder={t('studioChat.placeholder')}
          />
          <div className="studio-chat__bar">
            <button
              type="button"
              className="studio-chat__attach studio-chat__add"
              aria-label={t('studioChat.add')}
            >
              <Glyph name="add" />
            </button>
            <ModelPick />
            <EffortDots />
            <button
              type="submit"
              className="button small studio-chat__send"
              aria-label={t('studioChat.send')}
              disabled={typed === ''}
            >
              <Glyph name="arrow-up" />
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};

interface IHelpStudioBenchProps {
  state: IStudioState;
  /** What the version line says. */
  line: ReturnType<typeof studioVersionLine>;
  stage: ReactNode;
  /** The work tab open under the stage, and what it shows. */
  tab: (typeof WORK_TABS)[number][0];
  work: ReactNode;
  chat: ReactNode;
}

/** The bench: the project and what is done with it, the stage over the work
 * tabs, and the chat beside the two. */
export default function HelpStudioBench({
  state,
  line,
  stage,
  tab,
  work,
  chat,
}: IHelpStudioBenchProps) {
  const { t } = useTranslation();
  const tabs = useMemo(
    () => WORK_TABS.map(([id, label]) => ({ id, label: t(label) })),
    [t],
  );
  return (
    <div className="studio">
      <div className="studio-bench">
        <div className="studio-bench__top">
          <StudioProjects
            state={state}
            onNewProject={nothing}
            onLinkFolder={nothing}
            onOpenFile={nothing}
          />
          <StudioVersionLine
            line={line}
            standing={undefined}
            look={state.look}
            stage={undefined}
            onTryAgain={nothing}
          />
          <div className="studio-bench__ship">
            <StudioShipCard
              unfit={false}
              onAdd={nothing}
              onPlay={nothing}
              publishing={false}
              onPublish={nothing}
              exporting={false}
              onExport={nothing}
              unfitReason={undefined}
              onShowProblems={nothing}
              publishCall={line === 'asking' ? 'quiet' : line.publish}
            />
          </div>
        </div>

        <div className="studio-bench__grid studio-bench__grid--graph">
          <div className="studio-bench__main">
            <StudioStageArea stage={stage} resizable={false}>
              {null}
            </StudioStageArea>
            <StudioWorkTabs
              label={t('studio.work.label')}
              tabs={tabs}
              selected={tab}
              onSelect={nothing}
            >
              {work}
            </StudioWorkTabs>
          </div>
          <aside className="studio-bench__chat">{chat}</aside>
        </div>
      </div>
    </div>
  );
}
