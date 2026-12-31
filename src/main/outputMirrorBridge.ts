/* FluidEQ — GPL-3.0-or-later */
import { ipcRenderer, type IpcRendererEvent } from 'electron';
import type { TOutputDelayKind } from '../common/outputDelay';
import {
  type ISecondOutputChoice,
  type ISecondOutputsState,
  SECOND_OUTPUTS_ADOPT,
  SECOND_OUTPUTS_DELAY,
  SECOND_OUTPUTS_GET,
  SECOND_OUTPUTS_STATE,
  SECOND_OUTPUTS_TOGGLE,
  SECOND_OUTPUTS_VOLUME,
} from '../common/secondOutputs';

/**
 * The window's side of the second outputs. Main keeps them and keeps them
 * playing (`secondOutputKeeper.ts`); the page asks what is chosen and what
 * plays, is told when that changes, and sends what a hand changed.
 */
export const outputMirrorBridge = {
  getOutputMirrorProfiles: (
    deviceId: string,
  ): Promise<{ current: string; names: string[] }> =>
    ipcRenderer.invoke('output-mirror-profiles', deviceId),
  /** Undefined from a main that does not answer this page. */
  getSecondOutputs: (): Promise<ISecondOutputsState | undefined> =>
    ipcRenderer.invoke(SECOND_OUTPUTS_GET),
  toggleSecondOutput: (guid: string): Promise<void> =>
    ipcRenderer.invoke(SECOND_OUTPUTS_TOGGLE, guid),
  setSecondOutputVolume: (guid: string, volume: number): Promise<void> =>
    ipcRenderer.invoke(SECOND_OUTPUTS_VOLUME, guid, volume),
  /** The choice this page kept before main kept one; taken once, if at all. */
  adoptSecondOutputs: (choice: ISecondOutputChoice): Promise<void> =>
    ipcRenderer.invoke(SECOND_OUTPUTS_ADOPT, choice),
  onSecondOutputs: (listener: (state: ISecondOutputsState) => void) => {
    const receive = (_event: IpcRendererEvent, state: ISecondOutputsState) =>
      listener(state);
    ipcRenderer.on(SECOND_OUTPUTS_STATE, receive);
    return () => {
      ipcRenderer.removeListener(SECOND_OUTPUTS_STATE, receive);
    };
  },
  /** How far behind each running output plays, in milliseconds, about twice
   * a second (`mirror_control.h`). */
  onSecondOutputDelay: (
    listener: (
      guid: string,
      milliseconds: number,
      kind?: TOutputDelayKind,
    ) => void,
  ) => {
    const receive = (
      _event: IpcRendererEvent,
      guid: string,
      milliseconds: number,
      kind?: TOutputDelayKind,
    ) => listener(guid, milliseconds, kind);
    ipcRenderer.on(SECOND_OUTPUTS_DELAY, receive);
    return () => {
      ipcRenderer.removeListener(SECOND_OUTPUTS_DELAY, receive);
    };
  },
};
