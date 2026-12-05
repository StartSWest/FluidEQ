/* FluidEQ — GPL-3.0-or-later */
import { useEffect, useRef, useState } from 'react';
import { formatPresetName, useMouseDownOutside } from './utils/utils';
import IconButton, { IconName } from './widgets/IconButton';
import TextInput from './widgets/TextInput';
import { useTranslation } from './utils/I18nContext';
import { useFluidEqShell } from './utils/FluidEqContext';
import { presetRenameProblem } from './utils/presetRename';

interface IProps {
  /** The profile being renamed. */
  name: string;
  /** Every profile of this output, for the duplicate check. */
  names: readonly string[];
  /** Resolves once main has the new name; rejects with what went wrong. */
  rename(newName: string): Promise<void>;
  close(): void;
}

/**
 * A second output's profile renamed where it is picked — in the Second output
 * list and in the editing bar over the EQ, Tone and the other pages (Ivan,
 * 2026-12-02: "allow to rename second output profile right there"). The main
 * output's list renames in its own row (`PresetListItem`); this is the same
 * field, the same ✓ and ✕, and the same rule (`presetRenameProblem`), in the
 * place of the picker while it is open.
 */
const OutputProfileRename = ({ name, names, rename, close }: IProps) => {
  const { t } = useTranslation();
  const { isCaseSensitiveFs } = useFluidEqShell();
  const field = useRef<HTMLInputElement>(null);
  // The whole field and its buttons: ✓ is a click outside the input, and
  // with the input alone as the anchor the rename was dismissed before ✓ ran.
  const row = useRef<HTMLDivElement>(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  useMouseDownOutside<HTMLDivElement>(row, close);
  // The pencil was the request to type: the name is selected and ready,
  // rather than one more click away.
  useEffect(() => {
    field.current?.focus();
    field.current?.select();
  }, []);

  const submit = (newName: string) => {
    if (isSaving) {
      return;
    }
    if (newName === name) {
      close();
      return;
    }
    const problem = presetRenameProblem(
      name,
      newName,
      names,
      isCaseSensitiveFs,
    );
    if (problem !== undefined) {
      setError(t(problem));
      return;
    }
    setIsSaving(true);
    rename(newName)
      .then(close)
      .catch(() => {
        setError(t('extraOutput.profile.error'));
        setIsSaving(false);
      });
  };

  return (
    // `preset-rename` is the main list's own rename row: the same field, the
    // same cyan ✓ and quiet ✕, sized by the same rules.
    <div className="preset-rename output-profile-rename" ref={row}>
      <TextInput
        ref={field}
        value={name}
        ariaLabel={t('profiles.edit')}
        isDisabled={isSaving}
        errorMessage={error}
        handleSubmit={submit}
        handleEscape={close}
        formatInput={formatPresetName}
      />
      <div className="row icons">
        <IconButton
          icon={IconName.ACCEPT}
          // Read off the field: TextInput calls `handleEscape` whenever the
          // typed value passes back through the original, so mirroring it
          // into state aborted "Standard" → "Standard 2" on the way.
          handleClick={() => submit(field.current?.value ?? name)}
          isDisabled={isSaving}
        />
        <IconButton
          icon={IconName.CANCEL}
          handleClick={close}
          isDisabled={false}
        />
      </div>
    </div>
  );
};

export default OutputProfileRename;
