/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo, useState } from 'react';
import type { IMyCurve } from 'common/myCurves';
import type { ErrorDescription } from 'common/errors';
import { searchMatcher } from 'common/searchText';
import { useFluidEqContext } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import { importEqText } from '../utils/equalizerApi';
import MenuIcon from '../icons/MenuIcon';
import { DeviceHand, useIsDevice } from '../device/deviceStage';
import DeviceCurves from '../dsp/headset/DeviceCurves';
import DeviceSaid from '../dsp/headset/DeviceSaid';
import SeenField from '../dsp/headset/SeenField';
import { isCurveApplied } from './appliedCurve';
import MyCurveRow from './MyCurveRow';
import MyCurveAddDialog from './MyCurveAddDialog';
import MyCurvesExportDialog from './MyCurvesExportDialog';
import MyCurvesImportDialog from './MyCurvesImportDialog';
import {
  duplicateMyCurve,
  removeMyCurve,
  renameMyCurve,
  retryMyCurves,
  useMyCurvesState,
} from './myCurvesStore';
import '../styles/MyCurves.scss';

type TSort = 'recent' | 'name';
type TDialog = 'add' | 'export' | 'import' | undefined;

/**
 * My curves, the tab beside OPRA's library on the EQ Presets page: every
 * curve the listener kept, found by name, played as the headphone correction
 * or put into the EQ, and carried to another FluidEQ as one list (Ivan,
 * 2026-10-20: "users can add and name the curves and create nice list they
 * can export and import the list").
 */
export default function MyCurvesPanel() {
  const { t } = useTranslation();
  const { curves, isLoaded, isFailed } = useMyCurvesState();
  const { headphone, isBlockingError, refreshState, setGlobalError } =
    useFluidEqContext();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<TSort>('recent');
  const [dialog, setDialog] = useState<TDialog>();
  const [editing, setEditing] = useState<IMyCurve>();
  const [isApplying, setApplying] = useState(false);
  // On a theme's device one curve is in hand, and its presses act on it: the
  // one pressed, or what plays, or the first there is.
  const isDevice = useIsDevice();
  const [pickedId, setPickedId] = useState<string>();

  const shown = useMemo(() => {
    const matchesQuery = searchMatcher(query);
    const found = curves.filter((curve) => matchesQuery(curve.name));
    return sort === 'name'
      ? found.sort((a, b) => a.name.localeCompare(b.name))
      : found;
  }, [curves, query, sort]);

  // A change main could not keep is taken back by the store and said here.
  const report = (pending: Promise<unknown>) => {
    pending.catch((error) => setGlobalError(error as ErrorDescription));
  };

  const apply = async (curve: IMyCurve, destination: 'curve' | 'eq') => {
    setApplying(true);
    try {
      await importEqText(
        curve.text,
        curve.name,
        destination,
        destination === 'eq' ? curve.ears : 'both',
      );
      await refreshState({ revealBands: destination === 'eq' });
    } catch (error) {
      setGlobalError(error as ErrorDescription);
    } finally {
      setApplying(false);
    }
  };

  const isPlaying = (curve: IMyCurve) => isCurveApplied(curve.text, headphone);
  const rowOf = (curve: IMyCurve) => (
    <MyCurveRow
      key={curve.id}
      curve={curve}
      isPlaying={isPlaying(curve)}
      isDisabled={isApplying || isBlockingError}
      onApplyCurve={(chosen) => {
        apply(chosen, 'curve').catch(() => undefined);
      }}
      onApplyEq={(chosen) => {
        apply(chosen, 'eq').catch(() => undefined);
      }}
      onRename={(chosen, name) => report(renameMyCurve(chosen.id, name))}
      onDuplicate={(chosen) => report(duplicateMyCurve(chosen.id))}
      onEdit={setEditing}
      onDelete={(chosen) => report(removeMyCurve(chosen.id))}
    />
  );
  const picked = isDevice
    ? (shown.find(({ id }) => id === pickedId) ??
      shown.find(isPlaying) ??
      shown[0])
    : undefined;
  let deviceNote = t('myCurves.noMatch');
  let deviceTitle = '';
  if (isFailed) {
    deviceNote = t('myCurves.readFailedBody');
    deviceTitle = t('myCurves.readFailed');
  } else if (!isLoaded) {
    deviceNote = '';
  } else if (curves.length === 0) {
    deviceNote = t('myCurves.empty.body');
    deviceTitle = t('myCurves.empty.title');
  }

  return (
    <section className="my-curves" aria-label={t('myCurves.tab.mine')}>
      <header className="my-curves__header">
        <div>
          <h3>{t('myCurves.tab.mine')}</h3>
          <p>{t('myCurves.intro')}</p>
        </div>
        {/* Every action in one row (Ivan, 2026-11-03: "can we arrange these
            buttons better"): the whole list's way in and out, then a curve's,
            the loud one last. They used to stand in two rows of different
            widths, this pair here and the list's beside the search, and in
            a narrow panel Export list fell to a line of its own. Each pair
            stays together, so a row too narrow for four becomes two even
            rows of two, in every language. */}
        <div className="my-curves__actions">
          <div className="my-curves__pair">
            <DeviceHand id="list.import">
              <button
                type="button"
                className="button small subtle"
                disabled={!isLoaded}
                onClick={() => setDialog('import')}
              >
                {/* Into the tray, where Export comes out of it: side by side
                  the two read as opposite directions, not as one glyph
                  twice. */}
                <MenuIcon name="download" />
                {t('myCurves.import')}
              </button>
            </DeviceHand>
            <DeviceHand
              id="list.export"
              control={{ text: { off: curves.length === 0 } }}
            >
              <button
                type="button"
                className="button small subtle"
                disabled={curves.length === 0}
                onClick={() => setDialog('export')}
              >
                <MenuIcon name="upload" />
                {t('myCurves.export')}
              </button>
            </DeviceHand>
          </div>
          <div className="my-curves__pair">
            <DeviceHand id="list.squiglink">
              <button
                type="button"
                className="button small subtle"
                disabled={!isLoaded}
                onClick={() => setDialog('add')}
              >
                {/* A curve off a graph, never `import`: that glyph is drawn
                  exactly as `upload` is, and beside Export list it said the
                  opposite of what the button does. */}
                <MenuIcon name="graph" />
                {t('myCurves.importSquiglink')}
              </button>
            </DeviceHand>
            <DeviceHand id="list.add">
              <button
                type="button"
                className="button small"
                disabled={!isLoaded}
                onClick={() => setDialog('add')}
              >
                <MenuIcon name="plus" />
                {t('myCurves.add')}
              </button>
            </DeviceHand>
          </div>
        </div>
      </header>
      <DeviceSaid id="list.sort" control={{ value: sort }} />
      <div className="my-curves__toolbar">
        <SeenField
          label={t('myCurves.search')}
          value={query}
          onChange={setQuery}
          own="search.mine"
        />
        <label className="my-curves__search" htmlFor="my-curves-search">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M20 20l-4.2-4.2" />
          </svg>
          <input
            id="my-curves-search"
            type="search"
            placeholder={t('myCurves.search')}
            aria-label={t('myCurves.search')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div
          className="segmented my-curves__sort"
          role="group"
          aria-label={t('myCurves.sort')}
        >
          {(['recent', 'name'] as const).map((entry) => (
            <DeviceHand key={entry} id={`list.sort=${entry}`}>
              <button
                type="button"
                className={`segmented__option${sort === entry ? ' is-selected' : ''}`}
                aria-pressed={sort === entry}
                onClick={() => setSort(entry)}
              >
                {t(
                  entry === 'recent'
                    ? 'myCurves.sort.recent'
                    : 'myCurves.sort.name',
                )}
              </button>
            </DeviceHand>
          ))}
        </div>
      </div>

      {isFailed && (
        <div className="my-curves__empty" role="alert">
          <strong>{t('myCurves.readFailed')}</strong>
          <p>{t('myCurves.readFailedBody')}</p>
          {/* On a device it stands on Apply's key, which no curve needs. */}
          <DeviceHand
            id="pick.apply"
            control={{ text: { text: t('myCurves.retry') } }}
          >
            <button
              type="button"
              className="button small subtle my-curves__retry"
              onClick={() => report(retryMyCurves())}
            >
              {t('myCurves.retry')}
            </button>
          </DeviceHand>
        </div>
      )}
      {isLoaded && curves.length === 0 && (
        <div className="my-curves__empty">
          <strong>{t('myCurves.empty.title')}</strong>
          <p>{t('myCurves.empty.body')}</p>
        </div>
      )}
      {isDevice && (
        <DeviceCurves
          shown={shown}
          picked={picked}
          onPick={({ id }) => setPickedId(id)}
          onApply={(curve) => {
            if (!isPlaying(curve) && !isApplying && !isBlockingError) {
              apply(curve, 'curve').catch(() => undefined);
            }
          }}
          isPlaying={isPlaying}
          note={deviceNote}
          title={deviceTitle}
        >
          {picked && <ul>{rowOf(picked)}</ul>}
        </DeviceCurves>
      )}
      {!isDevice && isLoaded && curves.length > 0 && (
        <ul className="my-curves__list">
          {shown.map(rowOf)}
          {shown.length === 0 && (
            <li className="my-curves__none">{t('myCurves.noMatch')}</li>
          )}
        </ul>
      )}
      {editing && (
        <MyCurveAddDialog
          editing={editing}
          onClose={() => setEditing(undefined)}
        />
      )}

      {dialog === 'add' && (
        <MyCurveAddDialog onClose={() => setDialog(undefined)} />
      )}
      {dialog === 'export' && (
        <MyCurvesExportDialog
          curves={curves}
          onClose={() => setDialog(undefined)}
        />
      )}
      {dialog === 'import' && (
        <MyCurvesImportDialog onClose={() => setDialog(undefined)} />
      )}
    </section>
  );
}
