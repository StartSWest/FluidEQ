/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

// Imported first by `main.ts`, for what it does: a module that registers a
// handler as it loads must find the gate already standing.
import { guardHandlers } from './senderGate';

guardHandlers();
