/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ComponentProps } from 'react';
import lazyPage, { type ILazyPage } from '../utils/lazyPage';
// Type only: a value import would put the list in the window's launch script.
import type KeysList from './KeysList';

/** The list of keys, in a chunk of its own as the guide is. */
const KeysListPage: ILazyPage<ComponentProps<typeof KeysList>> = lazyPage(
  () => import(/* webpackChunkName: "page-keys" */ './KeysList'),
);

export default KeysListPage;
