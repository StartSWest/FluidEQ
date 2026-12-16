/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useId, useRef, useState } from 'react';
import { SOUND_DOOR_SERVER } from '../../common/soundChat/agentProviders';
import type { ISoundAgentActivity } from '../../common/soundChat/soundAgentActivity';
import type { IStudioAgentDoor } from '../../common/studioAgent';
import Glyph from '../community/Glyph';
import { selectAll, useStudioCopy } from '../studio/useStudioCopy';
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';
import '../styles/Button.scss';
import '../styles/StudioMaker.scss';
import soundAgentMessage from './soundAgentSetup';
import SoundAgentHowTo, { SoundAgentRequest } from './SoundAgentHowTo';
import SoundAgentProviders from './SoundAgentProviders';
import SoundAgentWho from './SoundAgentWho';
import { noteSoundAgentDoor, useSoundAgentProviders } from './soundAgentStore';
import { useSoundChat } from './soundChatStore';
import {
  isSoundAgentFoldKeptOpen,
  keepSoundAgentFoldOpen,
} from './soundAgentFoldMemory';

/**
 * "Use your own AI", in Tune with AI's pane: the switch that opens
 * FluidEQ's sound tools to an assistant of the member's own (Ivan,
 * 2026-12-10: "use your ai ... similar to what we did for scenes studio").
 *
 * FluidEQ adds itself to every AI assistant on the computer the moment the
 * switch goes on, and the card lists where it stands in each (Ivan,
 * 2026-12-15: "it needs to register always its own on each AI provider ...
 * never pending on any other ai"). It used to hand the member a message to
 * paste into their AI, which then set itself up: pasted into the wrong
 * assistant, or into one that was connected already, it sent Ivan round
 * "start a new session" again and again. That message stays for an AI
 * FluidEQ does not know, behind "Other AI".
 *
 * Once an assistant has said hello the card folds to the one line that
 * says which, so the pane is the activity under it (`SoundAgentFeed.tsx`).
 */

const bridge = () => window.electron?.ipcRenderer;

export default function SoundAgentLink({
  activity,
}: {
  activity: ISoundAgentActivity;
}) {
  const { t } = useTranslation();
  const id = useId();
  const setupId = useId();
  const [door, setDoor] = useState<IStudioAgentDoor>();
  const providers = useSoundAgentProviders();
  const [busy, setBusy] = useState(false);
  // Unfolded by the member; folded on its own when an AI first says hello,
  // unless the member opened it by hand this sitting (`soundAgentFoldMemory`).
  const [isUnfolded, setUnfolded] = useState(() =>
    isSoundAgentFoldKeptOpen('connection'),
  );
  const setupRef = useRef<HTMLPreElement>(null);
  // The record Tune with AI was last pressed on, for the request to copy.
  const askedPin = useSoundChat().asked?.pin;

  // Main's answer, whichever asked last; one that failed leaves what stood.
  const adopt = (answer: Promise<IStudioAgentDoor> | undefined) => {
    setBusy(true);
    (answer ?? Promise.resolve(undefined))
      .then((next) => {
        if (next) {
          setDoor(next);
          noteSoundAgentDoor(next);
        }
        return undefined;
      })
      .catch(() => undefined)
      .finally(() => setBusy(false));
  };
  useEffect(() => {
    let isMounted = true;
    bridge()
      ?.getSoundAgentDoor?.()
      .then((next) => {
        noteSoundAgentDoor(next);
        if (isMounted) {
          setDoor(next);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      isMounted = false;
    };
  }, []);

  const url = door?.open ? door.url : undefined;
  const key = door?.open ? door.key : undefined;
  const setup =
    url && key ? soundAgentMessage('other', url, key, SOUND_DOOR_SERVER) : '';
  const copy = useStudioCopy(setup, setupRef);
  useEffect(() => {
    if (copy.refused) {
      selectAll(setupRef.current);
    }
  }, [copy.refused, setup]);

  const { client, oldKeyAt } = activity;
  const helloSince = client?.since;
  // A knock with a key from before the newest: a session of the member's
  // AI that was open before it, which a new session of it fixes.
  const isOldKey = oldKeyAt !== undefined && oldKeyAt > (client?.since ?? 0);
  // What only the member can fix: an old key's knock, or an assistant whose
  // settings could not be written or were changed by hand, each with its line
  // and its Retry or key inside the fold.
  const needsMember =
    isOldKey ||
    Object.values(providers ?? {}).some(
      ({ state }) => state === 'failed' || state === 'edited',
    );
  // Folded whenever an assistant first says hello (Ivan, 2026-12-16:
  // "collapse the other pane that says connection too on first ai reply"),
  // unless the member opened it by hand this sitting, or something in it
  // needs them.
  useEffect(() => {
    if (
      helloSince !== undefined &&
      !needsMember &&
      !isSoundAgentFoldKeptOpen('connection')
    ) {
      setUnfolded(false);
    }
  }, [helloSince, needsMember]);
  // Opened again the moment something needs the member; they can still fold
  // it from its line once they have seen it.
  useEffect(() => {
    if (needsMember) {
      setUnfolded(true);
    }
  }, [needsMember]);
  const isFolded = Boolean(url && client && !isUnfolded);

  const head = (
    <div className="studio-agent__head">
      <span className="studio-agent__glyph" aria-hidden="true">
        <Glyph name="studio" />
      </span>
      <div className="studio-agent__words">
        {client && url ? (
          <SoundAgentWho activity={activity} providers={providers} />
        ) : (
          <>
            <label className="studio-agent__title" htmlFor={id}>
              {t('soundChat.own.title')}
            </label>
            <span className="studio-agent__text">
              {t(url ? 'soundChat.own.bodyOn' : 'soundChat.own.body')}
            </span>
          </>
        )}
      </div>
      <Switch
        id={id}
        ariaLabel={t('soundChat.own.title')}
        isOn={door?.open === true}
        isDisabled={!door || busy}
        handleToggle={() => adopt(bridge()?.setSoundAgentDoor?.(!door?.open))}
      />
    </div>
  );

  return (
    <div className={`studio-agent sound-agent${url ? ' is-open' : ''}`}>
      {head}
      {door?.failed && (
        <p className="studio-notice" role="alert">
          {t('studio.agent.failed')}
        </p>
      )}
      {url && client && (
        <button
          type="button"
          className="button small subtle sound-agent__fold"
          aria-expanded={!isFolded}
          aria-controls={setupId}
          onClick={() => {
            if (isFolded) {
              keepSoundAgentFoldOpen('connection');
            }
            setUnfolded(isFolded);
          }}
        >
          <span>{t('soundChat.own.connection')}</span>
          <Glyph name="chevron-right" />
        </button>
      )}
      {/* With the card folded, the request stays a press away. */}
      {url && isFolded && (
        <div className="sound-agent__request">
          <SoundAgentRequest pin={askedPin} />
        </div>
      )}
      {url && key && (
        <div id={setupId} className="sound-agent__setup" hidden={isFolded}>
          <SoundAgentProviders
            otherAi={
              <div className="sound-agent__other">
                <span className="sound-agent__provider-name">
                  {t('soundChat.own.other')}
                  <small>{t('soundChat.own.otherHint')}</small>
                </span>
                <button
                  type="button"
                  className="button small subtle"
                  onClick={copy.copy}
                >
                  <Glyph name={copy.done ? 'check' : 'copy'} />
                  {t(
                    copy.done
                      ? 'studio.maker.copied'
                      : 'soundChat.own.copyOther',
                  )}
                </button>
              </div>
            }
          />
          {copy.refused && (
            <>
              <pre
                ref={setupRef}
                className="studio-prompt studio-agent__code"
                role="region"
                // A scrolling box must take focus, or no keyboard can scroll
                // what is in it (WCAG 2.1.1); its role and label name it.
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
                aria-label={t('soundChat.own.other')}
              >
                {setup}
              </pre>
              <p className="studio-notice" role="status">
                {t('studio.agent.copyFailed')}
              </p>
            </>
          )}
          <SoundAgentHowTo
            pin={askedPin}
            canOpen={Object.values(providers ?? {}).some(
              (state) => state.state === 'connected' && state.canOpen === true,
            )}
          />
          {isOldKey && (
            <p className="studio-notice" role="status">
              {t('soundChat.own.oldKey')}
            </p>
          )}
          <div className="sound-agent__key">
            <span className="studio-agent__key">
              <Glyph name="shield" />
              {t('soundChat.own.keyHint')}
            </span>
            <button
              type="button"
              className="button small subtle"
              disabled={busy}
              onClick={() => adopt(bridge()?.newSoundAgentKey?.())}
            >
              <Glyph name="refresh" />
              {t('studio.agent.newKey')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
