/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { THandIconPlace } from '../../common/lookPackHand';
import MenuIcon from '../icons/MenuIcon';
import { WORKSPACE_PLACES } from './workspacePlaces';

/**
 * A place's drawing wherever the place is named: its tab, its row in the
 * actions menu, the list of what can be switched off. A theme may draw the
 * places by its own hand (`ThemeHand.scss`), and then all of them with it,
 * never one place two ways.
 */
const PlaceIcon = ({
  place,
  className = 'menu-icon',
}: {
  place: THandIconPlace;
  className?: string;
}) => (
  <MenuIcon
    // The equaliser is a group of pages and not one of the bar's places.
    name={place === 'eq' ? 'layout' : WORKSPACE_PLACES[place].icon}
    className={`${className} place-icon place-icon--${place}`}
  />
);

export default PlaceIcon;
