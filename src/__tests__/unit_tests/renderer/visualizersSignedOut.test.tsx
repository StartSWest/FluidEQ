/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { requestAccountPanel } from '../../../renderer/account/accountPanel';
import VisualizersSignedOut from '../../../renderer/plus/VisualizersSignedOut';
import { landInGalleryOnSignIn } from '../../../renderer/plus/signedOutLanding';
import en from '../../../common/i18n/en';

// Ivan, 2026-11-13: both ways in from the signed-out page land in the
// gallery with Not mine yet on once the account is in; creating one opens
// the account panel on its Create account form.
jest.mock('../../../renderer/account/accountPanel', () => ({
  requestAccountPanel: jest.fn(),
}));
jest.mock('../../../renderer/plus/signedOutLanding', () => ({
  landInGalleryOnSignIn: jest.fn(),
}));

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
});

const creates = () =>
  screen.getAllByRole('button', {
    name: new RegExp(en['plus.signedOut.create']),
  });

// One starter credit since 2026-11-24 (server 0119): the singular forms.
it('says what the starter credit is, with the number in it', () => {
  render(<VisualizersSignedOut onSignIn={jest.fn()} />);
  expect(
    screen.getByRole('heading', { name: en['plus.signedOut.storeTitle'] }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: '1 scene, free' }),
  ).toBeInTheDocument();
  expect(creates()[0]).toHaveTextContent('and get 1 scene');
});

it('creates an account and lands in the gallery afterwards', async () => {
  const onSignIn = jest.fn();
  render(<VisualizersSignedOut onSignIn={onSignIn} />);
  await userEvent.click(creates()[1]);
  expect(requestAccountPanel).toHaveBeenCalledWith('signUp');
  expect(landInGalleryOnSignIn).toHaveBeenCalledTimes(1);
  expect(onSignIn).not.toHaveBeenCalled();
});

it('signs in quietly, and lands in the gallery afterwards too', async () => {
  const onSignIn = jest.fn();
  render(<VisualizersSignedOut onSignIn={onSignIn} />);
  await userEvent.click(
    screen.getAllByRole('button', { name: en['account.signIn'] })[1],
  );
  expect(onSignIn).toHaveBeenCalledTimes(1);
  expect(landInGalleryOnSignIn).toHaveBeenCalledTimes(1);
  expect(requestAccountPanel).not.toHaveBeenCalled();
});

// Ivan, 2026-12-14 (the signed-out welcome's option A, "the mixed mosaic
// with each picture naming its kind"; 2026-12-15 "also mention meters and
// waves"): the wall is what the Store holds, one
// picture of each kind, the kind over the name, and every kind is listed
// under it by its shelf's name.
it('names each picture on the wall by its kind, and lists every kind', async () => {
  const { container } = render(<VisualizersSignedOut onSignIn={jest.fn()} />);
  await waitFor(() =>
    expect(container.querySelector('.signed-out__wall[aria-busy]')).toBeNull(),
  );
  expect(
    Array.from(
      container.querySelectorAll('.signed-out__wall figcaption'),
      (caption) => [
        caption.querySelector('.signed-out__kind')?.textContent,
        caption.querySelector('.signed-out__name')?.textContent,
      ],
    ),
  ).toEqual([
    [en['lookStore.kind.theme'], en['plus.welcome.look.jadeTemple']],
    [en['lookStore.kind.scene'], en['plus.welcome.scene.neonHorizon']],
    [en['lookStore.kind.rack'], en['plus.welcome.look.walnutValves']],
    [en['lookStore.part.knob'], en['plus.welcome.look.chronograph']],
    [en['lookStore.part.slider'], en['plus.welcome.look.jadeHandle']],
    [en['lookStore.part.graph'], en['plus.welcome.look.sakura']],
    [en['lookStore.part.wave'], en['plus.welcome.look.aurora']],
    [en['lookStore.part.meter'], en['plus.welcome.look.studioLed']],
  ]);
  const kinds = screen.getByText(en['plus.signedOut.storeKinds'])
    .nextElementSibling as HTMLElement;
  expect(
    within(kinds)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual([
    en['lookStore.place.scenes'],
    en['lookStore.place.theme'],
    en['lookStore.place.rack'],
    en['lookStore.place.knobs'],
    en['lookStore.place.sliders'],
    en['lookStore.place.graphs'],
    en['lookStore.place.waves'],
    en['lookStore.place.meters'],
  ]);
});
