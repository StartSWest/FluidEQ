/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect } from 'react';
import { useHoldGraphAutoCycle } from '../utils/graphAutoCycle';
import { startThemeShow } from './showPlayer';
import { useThemeShow } from './showStore';

/**
 * Runs the show for the window's whole life, in the app and in the compact
 * player. Mounted once; draws nothing. While it plays, each theme brings the
 * graph's look with it, so the scenes' own Auto rests: the two would take
 * turns undoing each other.
 */
export default function ThemeShowKeeper() {
  const { playing } = useThemeShow();
  useHoldGraphAutoCycle(playing);
  useEffect(() => startThemeShow(), []);
  return null;
}
