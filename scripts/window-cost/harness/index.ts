/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

// In this order: storage and the capture stood in for, main's answers laid
// over the captures' own, then the real preload, which exposes
// `window.electron` for the production window that loads after this file.
import './seed';
import './answers';
import 'main/preload';
