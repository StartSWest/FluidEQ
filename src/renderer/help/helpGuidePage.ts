/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ComponentProps } from 'react';
import lazyPage, { type ILazyPage } from '../utils/lazyPage';
// Type only: a value import would bring the guide back into the window's
// launch script, and with it every figure it draws from the app's own parts.
import type HelpGuide from './HelpGuide';

/**
 * The guide, in a chunk of its own. It and What's New were a quarter of the
 * script every launch read and kept (819 of its 3,321 files), for two things
 * most launches never open. Its stylesheet stays in the window's one sheet.
 */
const HelpGuidePage: ILazyPage<ComponentProps<typeof HelpGuide>> = lazyPage(
  () => import(/* webpackChunkName: "page-help" */ './HelpGuide'),
);

export default HelpGuidePage;
