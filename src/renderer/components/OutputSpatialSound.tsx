/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Output card's word on Windows' spatial sound: which format is on for
 * the chosen output, and the way to the page that has it.
 *
 * It stands under the own-effects switch because it is the same question —
 * what else shapes this output's sound — for the headsets whose effect is not
 * an entry in Windows' effect lists at all: a Dolby Atmos or DTS Headphone:X
 * licence in the box, played by Windows' spatial sound. The switch above
 * neither lists that nor takes it off, and Windows lets nobody but the
 * format's own app set it (`common/spatialSound.ts`), so this is a light and
 * a button, not a second switch: a switch that could not switch would be the
 * bug this card was sent back for once already.
 *
 * Shown under either engine and with or without the switch above: the format
 * plays on the output whichever is in use. Nothing is shown while it is off,
 * or where Windows did not answer.
 */

import type { IAudioDevice } from '../../common/constants';
import { spatialSoundOn } from '../../common/spatialSound';
import { useTranslation } from '../utils/I18nContext';
import { openWindowsSoundSettings } from '../utils/soundSettings';
import Button from '../widgets/Button';
import '../styles/ExtraOutputs.scss';
import '../styles/OutputSpatialSound.scss';

interface IOutputSpatialSoundProps {
  device: IAudioDevice | undefined;
}

const OutputSpatialSound = ({ device }: IOutputSpatialSoundProps) => {
  const { t } = useTranslation();
  const spatial = spatialSoundOn(device);
  if (!spatial) {
    return null;
  }
  return (
    <section className="output-spatial" aria-label={t('output.spatial.title')}>
      <div className="extra-outputs__row">
        {/* A light where the row above has its switch: on, and not this
            app's to turn. */}
        <span className="output-spatial__light" aria-hidden="true">
          <span className="device-dot active" />
        </span>
        <span className="extra-outputs__text">
          <span className="extra-outputs__name">
            {spatial.name ?? t('output.spatial.unnamed')}
          </span>
          <span className="extra-outputs__profile output-spatial__state">
            {t('output.spatial.on')}
          </span>
        </span>
      </div>
      <p className="output-spatial__about">{t('output.spatial.about')}</p>
      <Button
        ariaLabel={t('output.openSoundSettings')}
        isDisabled={false}
        className="small subtle output-spatial__open"
        handleChange={openWindowsSoundSettings}
      >
        {t('output.openSoundSettings')}
      </Button>
    </section>
  );
};

export default OutputSpatialSound;
