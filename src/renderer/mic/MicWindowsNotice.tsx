/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Under the Mic tab's header, when an app records another microphone than
 * the one on the tab: which one, and the press that makes this one Windows'
 * microphone for apps and calls (`common/windowsMic.ts`). Calls are named
 * apart because Windows keeps a microphone of their own, and it is the one
 * WhatsApp, Discord and Teams record (Ivan's PC, 2026-12-15).
 */

import type { IFluidEngineMicrophone } from '../../common/audioEngine';
import type { IWindowsMic, TWindowsMicPlace } from '../../common/windowsMic';
import { useTranslation } from '../utils/I18nContext';
import type { TWindowsMicSet } from './useWindowsMic';

interface IMicWindowsNoticeProps {
  mic: IFluidEngineMicrophone;
  place: TWindowsMicPlace;
  windows: IWindowsMic | null | undefined;
  microphones: readonly IFluidEngineMicrophone[];
  setting: TWindowsMicSet;
  onUse: (guid: string) => void;
}

const MicWindowsNotice = ({
  mic,
  place,
  windows,
  microphones,
  setting,
  onUse,
}: IMicWindowsNoticeProps) => {
  const { t } = useTranslation();
  if (place === 'both' || place === 'unknown' || !windows) {
    return null;
  }
  // Only calls differ: name the calls mic. Otherwise the apps' own one.
  const callsOnly = place === 'apps';
  const otherGuid = callsOnly ? windows.calls : windows.apps;
  const other = microphones.find(
    (each) => each.guid.toUpperCase() === otherGuid,
  );
  const name = other?.name;
  // A mic the helper does not list (disabled, or listed late) has no name to
  // give: the sentence then says "another mic" without one.
  const title = (() => {
    if (!callsOnly) {
      return name
        ? t('mic.windows.apps', { name })
        : t('mic.windows.appsUnnamed');
    }
    if (!name) {
      return t('mic.windows.callsUnnamed');
    }
    return other?.attached === false
      ? t('mic.windows.callsBare', { name })
      : t('mic.windows.calls', { name });
  })();
  const button = (() => {
    if (setting === 'working') {
      return t('mic.windows.working');
    }
    return callsOnly ? t('mic.windows.useForCalls') : t('mic.windows.use');
  })();

  return (
    <div className="mic-notice mic-notice--windows" role="status">
      <p className="mic-notice__text">
        <strong>{title}</strong>
        <span>
          {setting === 'failed'
            ? t('mic.windows.failed')
            : t('mic.windows.body', { mic: mic.name })}
        </span>
      </p>
      <button
        type="button"
        className="button small"
        disabled={setting === 'working'}
        onClick={() => onUse(mic.guid)}
      >
        {button}
      </button>
    </div>
  );
};

export default MicWindowsNotice;
