/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gamingProfileOf } from '../../common/games';
import {
  GAMING_PROFILE_NAME_MAX,
  type IYoursGamingProfile,
  yoursGamingProfileId,
} from '../../common/gaming';
import DspPresetSaveDialog from '../dsp/DspPresetSaveDialog';
import Chevron from '../icons/Chevron';
import MenuIcon, { type MenuIconName } from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu from '../widgets/AnchoredMenu';
import useGamingShare from './people/useGamingShare';
import { useGameProfiles } from './useGameSound';

/**
 * What Rename names: the profile the picker shows, when it is one of Yours,
 * or this game's own copy of a profile that cannot be renamed (a ready-made
 * one, or one of Yours deleted since).
 */
export interface IGamingRename {
  target: 'profile' | 'copy';
  /** The name the field opens with: the one being changed. */
  current: string;
  onRename: (name: string) => void;
}

interface IGamingSaveMenuProps {
  gameName: string;
  profileName: string;
  /** One of the listener's own, which "Update" can write the copy into. */
  isYours: boolean;
  isBusy: boolean;
  onSaveNew: (name: string) => void;
  onUpdate: () => void;
  /**
   * The profile opened for editing in the Lab under the violet bar ("One
   * Curve filter", frame 5): one of Yours in place, a ready-made one as a
   * copy. Absent while it cannot be: the game's sound is not on, or a
   * Community profile is being tried.
   */
  onEdit?: () => void;
  /**
   * The copy made again from its profile. Absent when the profile was
   * deleted: there is nothing to start again from, and the press read a
   * file that is gone ("Failed to read or modify preset files", 2026-12-03).
   */
  onReset?: () => void;
  rename: IGamingRename;
  /**
   * The profile the game plays from, shared from here (Ivan, 2026-12-08:
   * "share the copy right there from the menu"). Only one of Yours can go
   * out: a ready-made one is FluidEQ's, and Save as a new profile is how a
   * game's sound becomes one of Yours.
   */
  share?: {
    profile: IYoursGamingProfile;
    /** The game's copy is tuned away from it, so it is not what is shared. */
    isTuned: boolean;
  };
  onDelete: () => void;
}

type TNaming = 'save' | 'rename';
type TView = 'main' | 'share';

interface IItemProps {
  icon: MenuIconName;
  label: string;
  hint?: string;
  isDanger?: boolean;
  /** Opens a view of its own in the menu, so it carries the way in. */
  opensView?: boolean;
  onPress: () => void;
}

const Item = ({
  icon,
  label,
  hint,
  isDanger = false,
  opensView = false,
  onPress,
}: IItemProps) => (
  <button
    type="button"
    role="menuitem"
    className={`gaming-save__item${isDanger ? ' is-danger' : ''}`}
    onClick={onPress}
  >
    <MenuIcon name={icon} className="gaming-save__icon" />
    <span className="gaming-save__text">
      <span className="gaming-save__label">{label}</span>
      {hint && <span className="gaming-save__hint">{hint}</span>}
    </span>
    {opensView && (
      <MenuIcon name="forward" className="gaming-save__icon is-way-in" />
    )}
  </button>
);

interface IShareViewProps {
  profile: IYoursGamingProfile;
  isTuned: boolean;
  onBack: () => void;
  /** A press that takes the reader elsewhere (the forum's composer). */
  onAway: () => void;
}

/**
 * The share list in place of the menu's own, with the way back at its head:
 * a menu inside a menu would hang off the side of one that already reaches
 * across half the Lab. It stays open after a press, because what the press
 * came to — "Link copied" — is said at its foot.
 */
const ShareView = ({ profile, isTuned, onBack, onAway }: IShareViewProps) => {
  const { t } = useTranslation();
  const games = useGameProfiles();
  const ownId = yoursGamingProfileId(profile.id);
  const usedBy = games
    .filter((game) => gamingProfileOf(game) === ownId)
    .map((game) => game.name);
  const { items, said, isDone, isWorking } = useGamingShare(profile, usedBy);

  return (
    <>
      <button
        type="button"
        className="gaming-save__back"
        aria-label={t('gaming.save.back')}
        onClick={onBack}
      >
        <MenuIcon name="back" className="gaming-save__icon" />
        <span className="gaming-save__back-title">
          {t('gaming.save.share', { profile: profile.name })}
        </span>
      </button>
      {isTuned && (
        <p className="gaming-save__note">
          {t('gaming.save.shareTuned', { profile: profile.name })}
        </p>
      )}
      {items.map((item) => (
        <span key={item.key} className="gaming-save__group">
          {item.startsGroup && (
            <span className="gaming-save__rule" role="separator" />
          )}
          <Item
            icon={item.icon}
            label={item.label}
            hint={item.detail}
            isDanger={item.isDanger}
            onPress={() => {
              if (isWorking) {
                return;
              }
              item.run();
              // Post on the forum opens the composer over the page: the menu
              // has nothing left to say there.
              if (item.key === 'forum') {
                onAway();
              }
            }}
          />
        </span>
      ))}
      {said && (
        <p
          className={`gaming-save__said${isDone ? ' is-done' : ''}`}
          role="status"
        >
          {said}
        </p>
      )}
    </>
  );
};

/**
 * Everything a game's copy can be done with, behind its one button (Ivan,
 * 2026-11-02): kept as a Gaming profile of its own, written into one of the
 * listener's profiles it came from, edited, shared, started again from its
 * profile, named, or taken away with the game. The profile a copy came from
 * is never what any of these change, unless the listener asks for exactly
 * that with Update, Edit or Rename on one of Yours.
 *
 * One Edit, never two: "Edit a copy of" and "Edit" side by side over the
 * same name read as the same press twice (Ivan, 2026-12-08: "this edit copy
 * thing can we simplify"). One of Yours is edited in place; a ready-made one
 * as a copy, since it cannot be changed.
 */
const GamingSaveMenu = ({
  gameName,
  profileName,
  isYours,
  isBusy,
  onSaveNew,
  onUpdate,
  onEdit,
  onReset,
  rename,
  share,
  onDelete,
}: IGamingSaveMenuProps) => {
  const { t } = useTranslation();
  const holder = useRef<HTMLSpanElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<TView>('main');
  const [naming, setNaming] = useState<TNaming>();

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const outside = (event: MouseEvent) => {
      if (
        !holder.current?.contains(event.target as Node) &&
        !content.current?.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        setOpen(false);
        holder.current?.querySelector('button')?.focus();
      }
    };
    window.addEventListener('mousedown', outside);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('mousedown', outside);
      window.removeEventListener('keydown', escape);
    };
  }, [open]);

  // A view swapped in by a press keeps the keyboard inside the menu: the
  // button that was pressed is gone, and focus would fall to the page.
  const swapped = useRef(false);
  useLayoutEffect(() => {
    if (swapped.current) {
      swapped.current = false;
      content.current?.querySelector('button')?.focus();
    }
  }, [view]);
  const show = (next: TView) => {
    swapped.current = true;
    setView(next);
  };

  const choose = (action: () => void) => {
    setOpen(false);
    action();
  };

  const mainItems = (
    <>
      <Item
        icon="filePlus"
        label={t('gaming.save.new')}
        hint={t('gaming.save.newHint', { game: gameName })}
        onPress={() => choose(() => setNaming('save'))}
      />
      {isYours && (
        <Item
          icon="save"
          label={t('gaming.save.update', { profile: profileName })}
          hint={t('gaming.save.updateHint')}
          onPress={() => choose(onUpdate)}
        />
      )}
      {onEdit &&
        (isYours ? (
          <Item
            icon="eqBars"
            label={t('gaming.edit.own', { profile: profileName })}
            hint={t('gaming.edit.ownHint')}
            onPress={() => choose(onEdit)}
          />
        ) : (
          <Item
            icon="duplicate"
            label={t('gaming.edit.copy', { profile: profileName })}
            hint={t('gaming.edit.copyHint')}
            onPress={() => choose(onEdit)}
          />
        ))}
      {share && (
        <Item
          icon="upload"
          label={t('gaming.save.share', { profile: share.profile.name })}
          hint={t('gaming.save.shareHint')}
          opensView
          onPress={() => show('share')}
        />
      )}
      <span className="gaming-save__rule" role="separator" />
      {onReset && (
        <Item
          icon="reset"
          label={t('gaming.save.reset', { profile: profileName })}
          hint={t('gaming.save.resetHint')}
          onPress={() => choose(onReset)}
        />
      )}
      {rename.target === 'profile' ? (
        <Item
          icon="pencil"
          label={t('gaming.save.renameProfile', { profile: profileName })}
          hint={t('gaming.save.renameProfileHint')}
          onPress={() => choose(() => setNaming('rename'))}
        />
      ) : (
        <Item
          icon="pencil"
          label={t('gaming.save.rename')}
          onPress={() => choose(() => setNaming('rename'))}
        />
      )}
      <Item
        icon="trash"
        label={t('gaming.save.delete')}
        hint={t('gaming.save.deleteHint')}
        isDanger
        onPress={() => choose(onDelete)}
      />
    </>
  );

  return (
    <span ref={holder} className="gaming-save">
      <button
        type="button"
        className="button small subtle"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={isBusy}
        onClick={() => {
          // Every opening starts at the menu's own list, not where the
          // last one was left.
          setView('main');
          setOpen(!open);
        }}
      >
        {t('gaming.save')}
        <Chevron />
      </button>
      <AnchoredMenu
        anchor={holder.current}
        isOpen={open}
        className="gaming-save__menu"
        ariaLabel={t('gaming.save')}
      >
        <div ref={content} className="gaming-save__items">
          {view === 'share' && share ? (
            <ShareView
              profile={share.profile}
              isTuned={share.isTuned}
              onBack={() => show('main')}
              onAway={() => setOpen(false)}
            />
          ) : (
            mainItems
          )}
        </div>
      </AnchoredMenu>
      {naming === 'save' && (
        <DspPresetSaveDialog
          existing={[]}
          titleKey="gaming.saveDialog.title"
          hintKey="gaming.saveDialog.hint"
          placeholderKey="gaming.saveDialog.placeholder"
          nameMax={GAMING_PROFILE_NAME_MAX}
          onSave={(name) => {
            setNaming(undefined);
            onSaveNew(name);
          }}
          onClose={() => setNaming(undefined)}
        />
      )}
      {naming === 'rename' && (
        <DspPresetSaveDialog
          existing={[]}
          initialName={rename.current}
          titleKey={
            rename.target === 'profile'
              ? 'gaming.profiles.renameTitle'
              : 'gaming.renameDialog.title'
          }
          hintKey={
            rename.target === 'profile'
              ? 'gaming.profiles.renameHint'
              : 'gaming.renameDialog.hint'
          }
          placeholderKey={
            rename.target === 'profile'
              ? 'gaming.saveDialog.placeholder'
              : 'gaming.renameDialog.placeholder'
          }
          nameMax={GAMING_PROFILE_NAME_MAX}
          onSave={(name) => {
            setNaming(undefined);
            if (name !== rename.current) {
              rename.onRename(name);
            }
          }}
          onClose={() => setNaming(undefined)}
        />
      )}
    </span>
  );
};

export default GamingSaveMenu;
