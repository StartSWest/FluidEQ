/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { PRODUCT_NAME } from '../common/branding';
import { type LocaleCode, translate } from '../common/i18n';
import type {
  ITrayMenuLook,
  ITrayMenuModel,
  ITrayMenuState,
  TTrayMenuRow,
} from '../common/trayMenu';
import type { TWindowMode } from '../common/windowMode';

/** What `tray.ts` knows and the menu shows. */
export interface ITrayMenuFacts {
  locale: LocaleCode;
  /** A downloaded update is waiting, and this build can install it. */
  canInstall: boolean;
  canCheck: boolean;
  canRecover: boolean;
  /** False while the Store part is switched off in the main menu. */
  hasStore?: boolean;
  /** The tray's own mark as it is worn now, a PNG data URL. */
  mark?: string;
}

/**
 * Every row of the menu, in the listener's language. Pure, so the order and
 * the conditions are a test's to hold (`trayMenuModel.test.ts`).
 *
 * `state` is absent until the app's window has said it, and while that
 * window cannot answer: then only what main does by itself is offered,
 * never a switch that would do nothing.
 */
export const trayMenuModel = ({
  facts,
  mode,
  version,
  state,
  look,
}: {
  facts: ITrayMenuFacts;
  mode: TWindowMode;
  version: string;
  state: ITrayMenuState | undefined;
  look: ITrayMenuLook;
}): ITrayMenuModel => {
  const say = (key: Parameters<typeof translate>[1]) =>
    translate(facts.locale, key, { product: PRODUCT_NAME });
  const rows: TTrayMenuRow[] = [];

  // First, as in Windows' own menu: position is the emphasis, and here it
  // is lit as well.
  if (facts.canInstall) {
    rows.push(
      {
        kind: 'action',
        act: 'install',
        label: say('app.tray.installUpdate'),
        icon: 'download',
        lit: true,
      },
      { kind: 'rule' },
    );
  }

  if (state) {
    rows.push(
      {
        kind: 'switch',
        act: 'power',
        label: say(
          state.power.on ? 'engineKey.toast.on' : 'engineKey.toast.off',
        ),
        icon: 'power',
        on: state.power.on,
        disabled: state.power.blocked,
      },
      {
        kind: 'switch',
        act: 'autoNormalize',
        label: say('sidebar.autoPreamp'),
        icon: 'level',
        on: state.autoNormalize.on,
        disabled: state.autoNormalize.disabled,
      },
    );
    if (state.transport) {
      rows.push({
        kind: 'transport',
        title: state.transport.title,
        ...(state.transport.subtitle
          ? { subtitle: state.transport.subtitle }
          : {}),
        isPlaying: state.transport.isPlaying,
        canToggle: state.transport.canToggle,
        canPrevious: state.transport.canPrevious,
        canNext: state.transport.canNext,
        labels: {
          previous: say('app.media.previous'),
          toggle: say('app.media.playPause'),
          next: say('app.media.next'),
        },
      });
    }
    rows.push({ kind: 'rule' });
  }

  rows.push(
    { kind: 'action', act: 'open', label: say('app.tray.open'), icon: 'open' },
    mode === 'player'
      ? {
          kind: 'action',
          act: 'mode',
          label: say('player.switch.toApp'),
          icon: 'app',
        }
      : {
          kind: 'action',
          act: 'mode',
          label: say('player.switch.toPlayer'),
          icon: 'player',
        },
  );
  if (facts.canRecover) {
    rows.push({
      kind: 'action',
      act: 'recover',
      label: say('app.tray.recoverWindow'),
      icon: 'recover',
    });
  }

  if (state) {
    rows.push({ kind: 'rule' });
    if (facts.hasStore !== false) {
      rows.push({
        kind: 'action',
        act: 'store',
        label: say('tabs.plusTab'),
        icon: 'plus',
      });
    }
    rows.push({
      kind: 'action',
      act: 'help',
      label: say('help.menu'),
      icon: 'guide',
    });
  }

  rows.push({ kind: 'rule' });
  if (facts.canCheck) {
    rows.push({
      kind: 'action',
      act: 'check',
      label: say('app.tray.checkForUpdates'),
      icon: 'restart',
    });
  }
  rows.push({
    kind: 'action',
    act: 'quit',
    label: say('app.tray.quit'),
    icon: 'quit',
  });

  // Under the name: the preset playing while FluidEQ is on, what off means
  // while it is off, nothing while the window has not said.
  let status = '';
  if (state) {
    status = state.power.on
      ? (state.preset ?? say('engineKey.toast.onDetail'))
      : say('engineKey.toast.offDetail');
  }

  return {
    lang: facts.locale,
    product: PRODUCT_NAME,
    version: version ? `v${version}` : '',
    status,
    isOn: state ? state.power.on : true,
    ...(facts.mark ? { mark: facts.mark } : {}),
    look,
    rows,
  };
};
