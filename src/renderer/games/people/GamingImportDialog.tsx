/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import { yoursGamingProfileId } from '../../../common/gaming';
import { findGamingShareCode } from '../../../common/gamingShare/gamingShareCode';
import DspPresetImportDialog from '../../dsp/DspPresetImportDialog';
import { addGamingProfile } from '../../utils/gamingShareApi';
import { useTranslation } from '../../utils/I18nContext';
import { sayGamingProfilesChanged } from '../useGamingData';

interface IGamingImportDialogProps {
  /** Kept in Yours: the new entry's id, for the page to show it. */
  onAdded: (entryId: string) => void;
  onClose: () => void;
}

/**
 * A Gaming profile from a pasted code, a post's text or a `.fluideq-gaming`
 * file, through the presets' own import door. Only the code in the text is
 * read, by main's strict decoder; anything wrong with it is said inside the
 * dialog, which stays open on the text.
 */
const GamingImportDialog = ({ onAdded, onClose }: IGamingImportDialogProps) => {
  const { t } = useTranslation();
  const [error, setError] = useState('');
  return (
    <DspPresetImportDialog
      titleKey="gamingShare.import.title"
      hintKey="gamingShare.import.dialogHint"
      placeholderKey="gamingShare.import.placeholder"
      accept=".fluideq-gaming,.txt"
      error={error}
      onImport={(text) => {
        const found = findGamingShareCode(text);
        if (!found) {
          setError(t('gamingShare.import.noCode'));
          return;
        }
        setError('');
        addGamingProfile(`FQG${found.version}.${found.payload}`)
          .then((saved) => {
            sayGamingProfilesChanged();
            onAdded(yoursGamingProfileId(saved.id));
            return saved;
          })
          .catch((problem: unknown) => {
            // eslint-disable-next-line no-console -- the one trace of why main refused the code; the dialog says only that it is damaged
            console.error('Gaming profile import failed', problem);
            setError(t('gamingShare.import.damaged'));
          });
      }}
      onClose={onClose}
    />
  );
};

export default GamingImportDialog;
