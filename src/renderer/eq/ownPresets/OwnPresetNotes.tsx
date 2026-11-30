/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useId, useRef, useState } from 'react';
import type { IDspCatalogEntry } from '../../dsp/dspPresetCatalog';
import MenuIcon from '../../icons/MenuIcon';
import { useTranslation } from '../../utils/I18nContext';
import { PresetNotesBody } from '../presetCard/PresetNotes';
import ReportPresetDialog from './rating/ReportPresetDialog';
import CommunityListingRow from '../people/CommunityListingRow';
import ForumPostPanel from '../people/ForumPostPanel';

interface IOwnPresetNotesProps {
  preset: IDspCatalogEntry;
  isAskingDelete: boolean;
  isDisabled: boolean;
  onEdit: () => void;
  onDuplicate: () => void;
  onRename: () => void;
  onAskDelete: () => void;
  onKeep: () => void;
  onDelete: () => void;
}

/**
 * Beside the grid, for one of the listener's presets: its name, what can be
 * done to it — Edit, the loud one, and Duplicate, Rename and Delete quietly
 * beside it — then what every preset's notes show: its curve drawn wide and
 * what its rack runs, stage by stage (`PresetNotesBody`). The actions
 * stand under the name, not at the foot, so a short pane never scrolls them
 * away. Delete asks in their place, naming the preset and what stops if it
 * is playing, before anything is gone.
 */
export const OwnPresetNotes = ({
  preset,
  isAskingDelete,
  isDisabled,
  onEdit,
  onDuplicate,
  onRename,
  onAskDelete,
  onKeep,
  onDelete,
}: IOwnPresetNotesProps) => {
  const { t } = useTranslation();
  const askId = useId();
  const confirmRef = useRef<HTMLDivElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  // The safe answer takes the focus, as every question that deletes does in
  // this app; and the whole question is brought into view, not just the
  // button, which in a short pane scrolled the words it answers away.
  useEffect(() => {
    if (!isAskingDelete) {
      return;
    }
    keepRef.current?.focus({ preventScroll: true });
    confirmRef.current?.scrollIntoView({ block: 'nearest' });
  }, [isAskingDelete]);
  return (
    <>
      <div className="eq-preset-tab__about">
        <strong>{preset.name}</strong>
        <span>{t('eq.own.about')}</span>
      </div>
      {isAskingDelete ? (
        // A group the question names, not an alertdialog: the app gives every
        // dialog by role a dialog's floor and edge, and this is a line of the
        // notes, not a window over them.
        <div
          ref={confirmRef}
          className="own-preset-notes__confirm"
          role="group"
          aria-labelledby={askId}
        >
          <span className="own-preset-notes__confirm-head">
            <span
              className="own-preset-notes__confirm-glyph"
              aria-hidden="true"
            >
              <MenuIcon name="trash" />
            </span>
            <span id={askId}>
              {t('eq.own.deleteAsk', { name: preset.name })}
            </span>
          </span>
          <span className="own-preset-notes__actions">
            <button
              type="button"
              ref={keepRef}
              className="button small subtle"
              onClick={onKeep}
            >
              {t('eq.own.keep')}
            </button>
            <button
              type="button"
              className="button small danger"
              onClick={onDelete}
            >
              {t('myCurves.delete')}
            </button>
          </span>
        </div>
      ) : (
        <div className="own-preset-notes__actions">
          <button
            type="button"
            className="button small"
            disabled={isDisabled}
            onClick={onEdit}
          >
            {t('eq.own.edit')}
          </button>
          <button
            type="button"
            className="button small subtle"
            onClick={onDuplicate}
          >
            {t('myCurves.duplicate')}
          </button>
          <button
            type="button"
            className="button small subtle"
            onClick={onRename}
          >
            {t('myCurves.rename')}
          </button>
          <button
            type="button"
            className="button small subtle"
            onClick={onAskDelete}
          >
            {t('myCurves.delete')}
          </button>
        </div>
      )}
      {/* In Community or not, and the press that changes it. */}
      {!isAskingDelete && <CommunityListingRow preset={preset} />}
      {/* A preset that is a post on the forum — the listener's own in
          Community, or one added from somebody's — its likes and comments,
          above what it is made of. */}
      {/* Taken out, the listener's own post is closed: nothing to show
          until it is shown again. */}
      {!isAskingDelete && preset.forumPost && !preset.forumPost.out && (
        <ForumPostPanel
          post={preset.forumPost.post}
          isOwn={preset.forumPost.own}
        />
      )}
      {/* One that came by a short link and no post: Report, quiet, as the
          link's own (premium 0128, kept at Ivan's word). */}
      {!isAskingDelete && preset.sharedId && !preset.forumPost && (
        <LinkPresetReport sharedId={preset.sharedId} name={preset.name} />
      )}
      <PresetNotesBody preset={preset} />
    </>
  );
};

/**
 * Report preset for one that came by a short link: the dialog of four
 * reasons, kept on FluidEQ's server under the link. On the listener's own
 * link the server refuses it, and the dialog says it is their own.
 */
const LinkPresetReport = ({
  sharedId,
  name,
}: {
  sharedId: string;
  name: string;
}) => {
  const { t } = useTranslation();
  const [isOpen, setOpen] = useState(false);
  const [isSent, setSent] = useState(false);
  return (
    <>
      {isSent ? (
        <span className="preset-post__reported">
          {t('presetRating.reportedPreset')}
        </span>
      ) : (
        <button
          type="button"
          className="button small plain preset-post__report is-alone"
          onClick={() => setOpen(true)}
        >
          <MenuIcon name="flag" />
          {t('presetRating.reportPreset')}
        </button>
      )}
      {isOpen && (
        <ReportPresetDialog
          sharedId={sharedId}
          name={name}
          review={null}
          onClose={(sent) => {
            setOpen(false);
            setSent((before) => before || sent);
          }}
        />
      )}
    </>
  );
};

/** Yours with nothing in it yet: what a preset of their own would be. */
export const OwnPresetsEmptyNotes = () => {
  const { t } = useTranslation();
  return (
    <div className="eq-preset-tab__about">
      <strong>{t('eq.own.emptyTitle')}</strong>
      <span>{t('eq.own.emptyHint')}</span>
    </div>
  );
};
