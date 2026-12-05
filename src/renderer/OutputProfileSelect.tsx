/* FluidEQ — GPL-3.0-or-later */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AUTOMATIC_PRESET_PREFIX, type IAudioDevice } from 'common/constants';
import Dropdown from './widgets/Dropdown';
import IconButton, { IconName } from './widgets/IconButton';
import OutputProfileRename from './OutputProfileRename';
import { useTranslation } from './utils/I18nContext';
import { assignDeviceProfile, renamePreset } from './utils/equalizerApi';
import { reportError } from './utils/logger';

interface IProps {
  device: IAudioDevice;
  presetName?: string;
  onChanged(): Promise<void>;
}

const OutputProfileSelect = ({
  device,
  presetName = '',
  onChanged,
}: IProps) => {
  const { t } = useTranslation();
  const [catalogue, setCatalogue] = useState({
    current: presetName,
    names: [] as string[],
  });
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const generation = useRef(0);
  const saving = useRef(false);
  const refresh = useCallback(async () => {
    generation.current += 1;
    const request = generation.current;
    try {
      const next = await window.electron.ipcRenderer.getOutputMirrorProfiles(
        device.id,
      );
      if (generation.current === request) {
        setCatalogue(next);
        setLoaded(true);
        setError('');
      }
    } catch (failure) {
      reportError('Could not read second output profiles', failure);
      if (generation.current === request) {
        setError(t('extraOutput.profile.error'));
      }
    }
  }, [device.id, t]);
  useEffect(() => {
    refresh();
    window.addEventListener('fluideq-presets-changed', refresh);
    window.addEventListener('fluideq-output-changed', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      generation.current += 1;
      window.removeEventListener('fluideq-presets-changed', refresh);
      window.removeEventListener('fluideq-output-changed', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh, presetName]);
  const select = async (name: string) => {
    if (!name || saving.current || name === catalogue.current) {
      return;
    }
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      await assignDeviceProfile(
        {
          deviceId: device.id,
          deviceGuid: device.guid,
          deviceName: device.name,
          presetName: name,
        },
        true,
      );
      await refresh();
      await onChanged();
    } catch (failure) {
      reportError('Could not change second output profile', failure);
      setError(t('extraOutput.profile.error'));
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };
  const names = [...new Set([catalogue.current, ...catalogue.names])].filter(
    Boolean,
  );
  // Only a profile somebody named: neutral is no profile, and the automatic
  // one is the output's own live tuning, which has no name to change.
  const canRename =
    loaded &&
    catalogue.current !== '' &&
    !catalogue.current.startsWith(AUTOMATIC_PRESET_PREFIX);
  const rename = async (newName: string) => {
    try {
      await renamePreset(catalogue.current, newName, device.id);
    } catch (failure) {
      reportError('Could not rename second output profile', failure);
      throw failure;
    }
    // Every other place showing this output's profiles reads it again: the
    // Second output list and the editing bar are two pickers on one profile.
    window.dispatchEvent(new Event('fluideq-presets-changed'));
    await refresh();
    await onChanged();
  };
  const options = names.map((name) => {
    const label = name.startsWith(AUTOMATIC_PRESET_PREFIX)
      ? t('output.mapping.live')
      : name;
    return { value: name, label, display: label };
  });
  // An empty assignment means neutral only after the catalogue has loaded.
  // Otherwise opening an editor briefly claims a sound it has not read yet.
  if (loaded && !catalogue.current) {
    options.unshift({
      value: '',
      label: t('output.mapping.neutral'),
      display: t('output.mapping.neutral'),
    });
  }
  if (isRenaming && canRename) {
    return (
      <OutputProfileRename
        name={catalogue.current}
        names={names}
        rename={rename}
        close={() => setIsRenaming(false)}
      />
    );
  }
  return (
    <div className="output-profile-select" aria-busy={busy || !loaded}>
      <div className="output-profile-select__row">
        <Dropdown
          name={`${t('extraOutput.profile')} — ${device.name}`}
          menuClassName="device-profiles-menu output-profile-menu"
          options={options.map((option) => ({
            ...option,
            display: (
              <span
                className="output-profile-select__name"
                title={option.label}
              >
                {option.label}
              </span>
            ),
          }))}
          value={catalogue.current}
          emptyOptionsPlaceholder={t('extraOutput.profile')}
          isDisabled={busy || !loaded || names.length === 0}
          handleChange={select}
        />
        {canRename && (
          <IconButton
            icon={IconName.EDIT}
            className="output-profile-select__rename"
            ariaLabel="profiles.edit"
            handleClick={() => setIsRenaming(true)}
            isDisabled={busy}
          />
        )}
      </div>
      {error && (
        <span className="extra-outputs__obstacle" role="alert">
          {error}
        </span>
      )}
    </div>
  );
};
export default OutputProfileSelect;
