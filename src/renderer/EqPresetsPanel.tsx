/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { useEffect, useState, type ReactNode } from 'react';
import OpraLibraryStatus from './components/OpraLibraryStatus';
import OpraPicker from './OpraPicker';
import MyCurvesPanel from './eq/MyCurvesPanel';
import { useMyCurves } from './eq/myCurvesStore';
import { DeviceHand } from './device/deviceStage';
import DeviceSaid from './dsp/headset/DeviceSaid';
import {
  OPEN_HEADPHONE_CORRECTIONS_EVENT,
  libraryAskedFor,
} from './eq/headphoneCorrectionsOpen';
import { useTranslation } from './utils/I18nContext';
import './styles/AutoEQPanel.scss';

type TLibrary = 'opra' | 'mine';

const LibraryTab = ({
  id,
  library,
  onPick,
  children,
}: {
  id: TLibrary;
  library: TLibrary;
  onPick: (id: TLibrary) => void;
  children: ReactNode;
}) => (
  <DeviceHand id={`library=${id}`}>
    <button
      type="button"
      role="tab"
      id={`autoeq-tab-${id}`}
      aria-selected={library === id}
      aria-controls="autoeq-library"
      className="autoeq-panel__tab"
      onClick={() => onPick(id)}
    >
      {children}
    </button>
  </DeviceHand>
);

/**
 * The page the reference picker lives on.
 *
 * It is a page rather than a component with a heading because the picker had
 * been a strip across the top of the EQ tab, where it was combo boxes and
 * a button with no room to say what any of them were for — and every band below
 * it paid for the height.
 *
 * Squiglink is a source for My curves, rather than a second library holding
 * the same imports (Ivan, 2026-10-25, approved Unified library mockup). Its
 * shortcut stays above the saved list so a growing list cannot bury it.
 *
 * My curves comes first and is where the page opens (Ivan, 2026-11-24: "move
 * my curves first then OPRA"): the curves somebody chose to keep are what
 * they come back for; the library of thousands is where they go looking once.
 */
const EqPresetsPanel = () => {
  const { t } = useTranslation();
  const [library, setLibrary] = useState<TLibrary>('mine');
  // An open that names a list shows it, the page already up or not: Add a
  // curve's From OPRA, with no OPRA correction to copy, leads to the library.
  useEffect(() => {
    const show = (event: Event) => {
      const asked = libraryAskedFor(event);
      if (asked) {
        setLibrary(asked);
      }
    };
    window.addEventListener(OPEN_HEADPHONE_CORRECTIONS_EVENT, show);
    return () =>
      window.removeEventListener(OPEN_HEADPHONE_CORRECTIONS_EVENT, show);
  }, []);
  const myCurves = useMyCurves();

  return (
    <section className="autoeq-panel" aria-labelledby="autoeq-panel-title">
      <div className="autoeq-panel__intro">
        <div>
          <p className="eyebrow">{t('autoeq.page.eyebrow')}</p>
          <h2 id="autoeq-panel-title">{t('autoeq.page.title')}</h2>
          <p>{t('autoeq.page.intro')}</p>
        </div>
        <OpraLibraryStatus />
      </div>

      <DeviceSaid
        id="library"
        control={{ value: library, text: { count: myCurves.length } }}
      />
      <div className="autoeq-panel__libraries" role="tablist">
        <LibraryTab id="mine" library={library} onPick={setLibrary}>
          {t('myCurves.tab.mine')}
          <span className="autoeq-panel__tab-count">{myCurves.length}</span>
        </LibraryTab>
        <LibraryTab id="opra" library={library} onPick={setLibrary}>
          {t('myCurves.tab.opra')}
        </LibraryTab>
      </div>

      <div
        id="autoeq-library"
        role="tabpanel"
        aria-labelledby={`autoeq-tab-${library}`}
        className="autoeq-panel__picker"
      >
        {library === 'opra' && <OpraPicker />}
        {library === 'mine' && <MyCurvesPanel />}
      </div>
    </section>
  );
};

export default EqPresetsPanel;
