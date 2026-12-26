/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  type CSSProperties,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { createPortal } from 'react-dom';
import { PRODUCT_NAME } from 'common/branding';
import DialogClose from '../components/DialogClose';
import DialogIdentity from '../components/DialogIdentity';
import { useKeyboardLayout } from '../graph/cameraKeyName';
import MenuIcon from '../icons/MenuIcon';
import DialogOrnaments from '../ornaments/DialogOrnaments';
import useOrnamentAnchor from '../ornaments/useOrnamentAnchor';
import { useTranslation } from '../utils/I18nContext';
import { isFeatureOn } from '../utils/features';
import holdFocusReturn from '../utils/focusReturn';
import runsOnMac from '../utils/platform';
import { useSceneCameraControl } from '../utils/sceneCameraControlStore';
import KeyBoard from './KeyBoard';
import KeyReadout from './KeyReadout';
import KeyRows, { placeElementId, rowElementId } from './KeyRows';
import { type IKeyWriter } from './keyWriting';
import type { TKeyPlaceId } from './keyTable';
import {
  keysOfRows,
  showKeys,
  type IKeysPage,
  type IShownPlace,
} from './shownKeys';
import useEngineKey from './useEngineKey';
import useKeysList from './useKeysList';
import '../styles/KeysList.scss';

interface IKeysListProps {
  /** The page the list is opened over: its keys come first. */
  page: IKeysPage;
  onClose: () => void;
  /** Opens where the on/off key is picked, in this list's place. */
  onPickEngineKey: () => void;
}

/**
 * Every key FluidEQ answers (Ivan, 2026-12-25): the keyboard, with the keys
 * that do something on this page lit, over the list of what each does. Hold
 * Ctrl, Shift or Alt and it shows what goes with them; press a key and the
 * list says what it does, without doing it.
 */
export default function KeysList({
  page,
  onClose,
  onPickEngineKey,
}: IKeysListProps) {
  const { t } = useTranslation();
  const anchor = useOrnamentAnchor();
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const layout = useKeyboardLayout();
  const { key: cameraKey } = useSceneCameraControl();
  const engineKey = useEngineKey();
  const writer = useMemo<IKeyWriter>(
    () => ({ t, isMac: runsOnMac(), layout, cameraKey }),
    [t, layout, cameraKey],
  );
  const places = useMemo(
    () =>
      showKeys({
        writer,
        page,
        engineKey: engineKey ?? '',
        isPartOn: isFeatureOn,
      }),
    [writer, page, engineKey],
  );
  const shown = useKeysList({ places, field, dialog, onClose });
  const { told } = shown;
  const hot = useMemo(() => keysOfRows(told.rows.slice(0, 1)), [told]);

  const close = useEffectEvent(onClose);
  useEffect(() => {
    const element = dialog.current;
    const giveFocusBack = holdFocusReturn();
    // The dialog is all its content; what is pressed outside it is the scrim.
    const onPress = (event: MouseEvent) => {
      const box = element?.getBoundingClientRect();
      if (
        box &&
        event.target === element &&
        (event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom)
      ) {
        close();
      }
    };
    element?.addEventListener('click', onPress);
    element?.showModal();
    field.current?.focus();
    return () => {
      element?.removeEventListener('click', onPress);
      element?.close();
      giveFocusBack();
    };
  }, []);

  // A key's answer is brought into sight; a row pointed at already is.
  useLayoutEffect(() => {
    if (told.isAsked && told.rows.length > 0) {
      document
        .getElementById(rowElementId(told.rows[0].id))
        ?.scrollIntoView({ block: 'nearest' });
    }
  }, [told]);

  /** Where a place's name was pressed; the search it was in is over by then. */
  const goingTo = useRef<TKeyPlaceId>(undefined);
  useLayoutEffect(() => {
    if (goingTo.current) {
      document
        .getElementById(placeElementId(goingTo.current))
        ?.scrollIntoView({ block: 'start' });
      goingTo.current = undefined;
    }
  });

  const placeButton = ({ id, name, rows }: IShownPlace) => {
    const isChosen = id === shown.chosen && !shown.isSearching;
    return (
      <button
        key={id}
        type="button"
        className={`keys-list__place${isChosen ? ' is-chosen' : ''}`}
        aria-current={isChosen ? 'true' : undefined}
        onClick={() => {
          goingTo.current = id;
          shown.choose(id);
        }}
      >
        {name}
        <span aria-hidden="true">{rows.length}</span>
      </button>
    );
  };
  const here = places.filter(({ isHere }) => isHere);

  return createPortal(
    <dialog
      ref={dialog}
      className="dialog-frame keys-list"
      aria-labelledby="keys-list-title"
      style={{ anchorName: anchor } as CSSProperties}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {/* In it, not beside it: beside a native dialog is under it. */}
      <DialogOrnaments anchor={anchor} />
      <aside className="dialog-frame__rail keys-list__rail">
        <DialogIdentity
          icon={<MenuIcon name="keyboard" />}
          eyebrow={PRODUCT_NAME}
          title={t('keys.title')}
          titleId="keys-list-title"
        />
        <div className="keys-list__search">
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <circle cx="7" cy="7" r="4.4" />
            <path d="M10.4 10.4L14 14" />
          </svg>
          <input
            ref={field}
            type="search"
            aria-label={t('keys.search')}
            placeholder={t('keys.search')}
            autoComplete="off"
            spellCheck={false}
            value={shown.query}
            onChange={(event) => shown.search(event.target.value)}
          />
        </div>
        <nav className="keys-list__places" aria-label={t('keys.places')}>
          {here.length > 0 && (
            <>
              <p>{t('keys.here')}</p>
              {here.map(placeButton)}
              <p>{t('keys.rest')}</p>
            </>
          )}
          {places.filter(({ isHere }) => !isHere).map(placeButton)}
        </nav>
      </aside>
      <DialogClose label={t('keys.close')} onClose={onClose} />
      <div className="dialog-frame__body keys-list__body">
        <div className="keys-list__deck">
          <KeyBoard
            writer={writer}
            light={shown.light}
            hot={hot}
            onKey={shown.pressOnBoard}
          />
          <div className="keys-readout" aria-live="polite">
            <KeyReadout
              writer={writer}
              places={shown.found}
              isSearching={shown.isSearching}
              held={shown.held}
              told={told.rows[0]}
            />
          </div>
        </div>
        <div
          className="keys-list__rows"
          onPointerLeave={() => shown.pointAt(undefined)}
        >
          <KeyRows
            places={shown.found}
            held={shown.held}
            told={told.rows}
            onPoint={shown.pointAt}
            hasNoEngineKey={engineKey === ''}
            onPickEngineKey={onPickEngineKey}
          />
          {shown.found.length === 0 && (
            <p className="keys-list__none">{t('keys.none')}</p>
          )}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
