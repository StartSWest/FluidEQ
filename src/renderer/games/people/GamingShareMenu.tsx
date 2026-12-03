/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import type { IYoursGamingProfile } from '../../../common/gaming';
import type { TListOutcome } from '../../eq/people/communityListing';
import listOutcomeKey, {
  isListDone,
} from '../../eq/people/communityListingText';
import PresetMenu, {
  type IPresetMenuItem,
} from '../../eq/presetCard/PresetMenu';
import { startGamingTopic } from '../../forum/gamingTopic';
import { exportGamingProfile } from '../../utils/gamingShareApi';
import { useTranslation } from '../../utils/I18nContext';
import {
  canListGamingProfile,
  choicesOf,
  gamingSoundChanged,
  isGamingProfileListed,
  showGamingInCommunity,
  takeGamingOutOfCommunity,
  updateGamingInCommunity,
} from './gamingListing';

interface IGamingShareMenuProps {
  profile: IYoursGamingProfile;
  /** The games that took a copy of it: what Made for starts as. */
  usedBy: readonly string[];
}

type TShareLine =
  | { kind: 'outcome'; outcome: TListOutcome }
  | { kind: 'exported' }
  | { kind: 'failed' };

const Caret = () => (
  <svg
    className="gaming-share__caret"
    viewBox="0 0 12 12"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M3 4.5l3 3 3-3" />
  </svg>
);

/**
 * Share on one of the listener's own Gaming profiles (frame 3 of the mockup
 * Ivan approved on 2026-12-03): every way out in one menu, each item saying
 * what it does — Show in Community, Post on the forum…, Copy link, Export to
 * a file — and, once it is in Community, Update (only while the profile no
 * longer sounds as its post does) and Take out. What a press came to is said
 * under the button, where the press was.
 *
 * Copy link is drawn and switched off: a link needs the site's short-link
 * page, which is not live yet, and a link that opens nothing is worse than
 * none. It says so in its own line.
 */
const GamingShareMenu = ({ profile, usedBy }: IGamingShareMenuProps) => {
  const { t } = useTranslation();
  const [isOpen, setOpen] = useState(false);
  const [working, setWorking] = useState(false);
  const [line, setLine] = useState<TShareLine | undefined>();
  const [isChanged, setChanged] = useState(false);
  const isListed = isGamingProfileListed(profile);
  const canList = canListGamingProfile(profile);

  // `usedBy` is a fresh array each render; its words are what matter.
  const usedKey = usedBy.join('\n');
  useEffect(() => {
    let current = true;
    gamingSoundChanged(profile, usedKey === '' ? [] : usedKey.split('\n'))
      .then((changed) => {
        if (current) {
          setChanged(changed);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [profile, usedKey]);

  const run = (work: () => Promise<TShareLine | undefined>) => {
    setWorking(true);
    setLine(undefined);
    work()
      .then(setLine)
      .catch((error: unknown) => {
        // eslint-disable-next-line no-console -- the one trace of what failed; the menu says only that the forum did not answer
        console.error('Gaming profile share failed', error);
        setLine({ kind: 'failed' });
      })
      .finally(() => setWorking(false));
  };
  const outcome = async (work: Promise<TListOutcome>) => ({
    kind: 'outcome' as const,
    outcome: await work,
  });
  const choices = choicesOf(profile, usedBy);

  const items: IPresetMenuItem[] = [
    ...(canList && !isListed
      ? [
          {
            key: 'show',
            icon: 'upload' as const,
            label: t('gamingShare.menu.show'),
            detail: t('gamingShare.menu.showDetail'),
            run: () =>
              run(() => outcome(showGamingInCommunity(profile, choices, t))),
          },
        ]
      : []),
    ...(canList
      ? [
          {
            key: 'forum',
            icon: 'forum' as const,
            label: t('gamingShare.menu.forum'),
            detail: t('gamingShare.menu.forumDetail'),
            run: () =>
              startGamingTopic(
                {
                  profileId: profile.id,
                  name: profile.name,
                  madeFor: [...choices.madeFor],
                  room: choices.room,
                  headphone: choices.headphone,
                },
                t('gamingShare.forum.template'),
              ),
          },
        ]
      : []),
    {
      key: 'link',
      icon: 'external',
      label: t('gamingShare.menu.link'),
      detail: t('gamingShare.menu.linkSoon'),
      isDisabled: true,
      run: () => undefined,
    },
    {
      key: 'export',
      icon: 'download',
      label: t('gamingShare.menu.export'),
      detail: t('gamingShare.menu.exportDetail'),
      run: () =>
        run(async () =>
          (await exportGamingProfile(profile.id, choices))
            ? { kind: 'exported' }
            : undefined,
        ),
    },
    ...(isListed && isChanged
      ? [
          {
            key: 'update',
            icon: 'upload' as const,
            label: t('gamingShare.menu.update'),
            detail: t('gamingShare.menu.updateDetail'),
            startsGroup: true,
            run: () =>
              run(() => outcome(updateGamingInCommunity(profile, usedBy))),
          },
        ]
      : []),
    ...(isListed
      ? [
          {
            key: 'out',
            icon: 'clear' as const,
            label: t('gamingShare.menu.takeOut'),
            detail: t('gamingShare.menu.takeOutDetail'),
            startsGroup: !isChanged,
            isDanger: true,
            run: () => run(() => outcome(takeGamingOutOfCommunity(profile))),
          },
        ]
      : []),
  ];

  let said: string | undefined;
  let isDone = false;
  if (line?.kind === 'outcome') {
    said = t(listOutcomeKey(line.outcome));
    isDone = isListDone(line.outcome);
  } else if (line?.kind === 'exported') {
    said = t('gamingShare.menu.exported');
    isDone = true;
  } else if (line?.kind === 'failed') {
    said = t('presetCommunity.failed');
  }

  return (
    <span className="gaming-share">
      <PresetMenu
        subject={profile.name}
        label={t('gamingShare.menu.label')}
        items={items}
        isOpen={isOpen}
        onOpenChange={setOpen}
        buttonClassName={`button small subtle gaming-share__button${
          working ? ' is-running' : ''
        }`}
        menuClassName="gaming-share-menu"
        buttonContent={
          <>
            <span>{t('gamingShare.menu.label')}</span>
            <Caret />
          </>
        }
      />
      {said && (
        <span
          className={`gaming-share__said${isDone ? ' is-done' : ''}`}
          role="status"
        >
          {said}
        </span>
      )}
    </span>
  );
};

export default GamingShareMenu;
