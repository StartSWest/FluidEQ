/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

interface IEngineKeyBridge {
  readEngineKey?: () => Promise<unknown>;
  setEngineKey?: (accelerator: string) => Promise<unknown>;
}

/** Main's side of the on/off key (`common/engineKey.ts`), where there is one. */
const engineKeyBridge = () =>
  window.electron?.ipcRenderer as IEngineKeyBridge | undefined;

export default engineKeyBridge;
