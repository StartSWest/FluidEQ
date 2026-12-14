/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useId, useState } from 'react';
import type { IUnloadPreferenceState } from 'main/ipc/unloadPreference';
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';
import MenuPreferenceIcon from './MenuPreferenceIcon';

const bridge = () => window.electron?.ipcRenderer;

// The last answer from main, kept while the menu is closed, so reopening it
// shows the state straight away rather than a frame of "off".
let known: IUnloadPreferenceState | undefined;

/**
 * Whether closing the window unloads its interface to free memory, under the
 * Start with Windows row in the tools menu's settings tray. The equaliser
 * itself keeps running; the warning under the switch names what pauses.
 */
const UnloadPicker = () => {
  const { t } = useTranslation();
  const switchId = useId();
  const [state, setState] = useState<IUnloadPreferenceState | undefined>(
    () => known,
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    bridge()
      ?.unloadPreference?.()
      .then((next) => {
        known = next;
        if (current) {
          setState(next);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, []);

  if (!state) {
    return null;
  }

  const choose = (wanted: boolean) => {
    setBusy(true);
    bridge()
      ?.setUnloadPreference?.(wanted)
      .then((saved) => {
        known = saved;
        setState(saved);
        return undefined;
      })
      .catch(() => undefined)
      .finally(() => setBusy(false));
  };

  return (
    <div className="menu-preference">
      <MenuPreferenceIcon name="tray" />
      <label htmlFor={switchId} className="menu-preference__label">
        {t('unload.label')}
      </label>
      <span className="menu-preference__switch">
        <Switch
          id={switchId}
          isOn={state.enabled}
          isDisabled={busy}
          handleToggle={() => choose(!state.enabled)}
          ariaLabel={t('unload.label')}
        />
      </span>
      <span className="menu-preference__note" role="note">
        {t('unload.note')}
      </span>
    </div>
  );
};

export default UnloadPicker;
