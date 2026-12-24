/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, useState } from 'react';
import { IDeEsserSettings } from '../../common/dsp/deEsser';
import { engineRunsDeEsser } from '../../common/engineHealth';
import DevicePicture from '../device/DevicePicture';
import { DeviceHand } from '../device/deviceStage';
import startDeEsserReader from '../device/readers/deEsser';
import { requestEngineUpdate } from '../utils/engineUpdateRequest';
import { useTranslation } from '../utils/I18nContext';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import Switch from '../widgets/Switch';
import { ProcessorCard } from './DspControls';
import DspDeEsserBar from './DspDeEsserBar';
import DspDeEsserControls from './DspDeEsserControls';
import { DeEsserSaid } from './DspDeEsserDevice';
import DspDeEsserGraph from './DspDeEsserGraph';
import { sameTune, TDeEsserTune } from './deEsserLens';

interface IDspDeEsserCardProps {
  deEsser: IDeEsserSettings;
  onPatch: (next: IDeEsserSettings) => void;
  onCommit: () => void;
  /** The stage's power switch, the same edit as the rail's (`dspStageSwitch`). */
  onToggle: () => void;
}

/**
 * The De-esser's page: what it did (`DspDeEsserGraph`), then its four
 * decisions (`DspDeEsserControls`). Before them, on an engine from before the
 * stage, the one thing the page cannot show: that it is not heard yet.
 */
const DspDeEsserCard = ({
  deEsser,
  onPatch,
  onCommit,
  onToggle,
}: IDspDeEsserCardProps) => {
  const { t } = useTranslation();
  // What the window already holds, never a new ask on mount.
  const status = useKnownAudioEngineStatus();
  const isEngineBehind =
    status?.engine === 'fluid' && !engineRunsDeEsser(status.fluid?.dllVersion);

  /** A sound edit stops a profile being that profile; bypass does not. */
  const patch = (next: Partial<IDeEsserSettings>) =>
    onPatch({ ...deEsser, ...next, presetId: '' });

  /**
   * The control in hand, which the display draws in the history's place. A
   * control letting go clears only itself: the pointer leaves one and enters
   * the next as two events, and the second must not be undone by the first.
   */
  const [tune, setTune] = useState<TDeEsserTune | undefined>(undefined);
  const onTune = (next: TDeEsserTune, engaged: boolean) =>
    setTune((now) => {
      if (engaged) {
        return next;
      }
      return now !== undefined && sameTune(now, next) ? undefined : now;
    });

  const isOff = !deEsser.enabled;
  // A device's reader is begun once and asks each frame how the stage runs.
  const running = useRef(deEsser);
  running.current = deEsser;

  return (
    <ProcessorCard
      id="dsp-de-esser"
      titleKey="dsp.deEsser.title"
      isEnabled={deEsser.enabled}
      onToggle={onToggle}
      toolbar={
        <DspDeEsserBar
          deEsser={deEsser}
          onChange={onPatch}
          onCommit={onCommit}
        />
      }
      beforePower={
        /* Through `onPatch`, not `patch`: listening to a stage is not
           editing it, so the profile keeps its name. */
        <div
          className="dsp-monitor-isolate"
          title={
            deEsser.isolate
              ? t('dsp.deEsser.isolateOn')
              : t('dsp.deEsser.isolateHint')
          }
        >
          <span
            className={`dsp-monitor-isolate-label${
              deEsser.isolate ? ' is-on' : ''
            }`}
            aria-hidden="true"
          >
            {t('dsp.deEsser.isolate')}
          </span>
          <DeviceHand
            id="stage.isolate"
            control={{ value: deEsser.isolate, text: { off: isOff } }}
          >
            <Switch
              id="dsp-de-esser-isolate"
              isOn={deEsser.isolate}
              isDisabled={isOff}
              handleToggle={() => {
                onPatch({ ...deEsser, isolate: !deEsser.isolate });
                onCommit();
              }}
              ariaLabel={t('dsp.deEsser.isolate')}
            />
          </DeviceHand>
        </div>
      }
    >
      {isEngineBehind ? (
        <div className="dsp-de-esser-engine">
          <p>{t('dsp.deEsser.engineOld')}</p>
          {status?.fluidUpdateReady === true ? (
            <button
              type="button"
              className="button small"
              onClick={requestEngineUpdate}
            >
              {t('engineUpdate.action')}
            </button>
          ) : null}
        </div>
      ) : null}

      <DeEsserSaid deEsser={deEsser} isEngineBehind={isEngineBehind} />
      <DevicePicture read={() => startDeEsserReader(() => running.current)}>
        <DspDeEsserGraph deEsser={deEsser} tune={tune} />
      </DevicePicture>

      <DspDeEsserControls
        deEsser={deEsser}
        onEdit={patch}
        onCommit={onCommit}
        onTune={onTune}
      />
    </ProcessorCard>
  );
};

export default DspDeEsserCard;
