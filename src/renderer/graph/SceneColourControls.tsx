/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import {
  resolveParamName,
  type IScenePackColour,
  type IScenePackPalette,
} from 'common/scenePacks';
import { isShownBy, type TShowWhen } from 'common/sceneShowWhen';
import StudioColour from '../studio/StudioColour';
import StudioPalette from '../studio/StudioPalette';
import { useTranslation } from '../utils/I18nContext';
import { useSceneColourControls } from '../utils/sceneAppColours';
import {
  setSceneColour,
  setScenePalette,
  useSceneColourChoice,
} from '../utils/sceneColourChoiceStore';
import { useListenerParams } from '../utils/sceneParamStore';

interface IShownColours {
  palettes: readonly IScenePackPalette[];
  colours: readonly IScenePackColour[];
}

/**
 * The colours `lookId` offers just now: its palettes and single colours, less
 * the ones its choices have put away (`sceneShowWhen.ts`) as the listener
 * has them, the same as the Studio. Undefined for a scene that has none, or
 * until it has loaded.
 */
export const useShownSceneColours = (
  lookId: string,
): IShownColours | undefined => {
  const controls = useSceneColourControls(lookId);
  const params = useListenerParams(lookId);
  return useMemo(() => {
    if (!controls) {
      return undefined;
    }
    const standing = Object.fromEntries(
      controls.params.map((param) => [
        param.id,
        params?.[param.id] ?? param.value,
      ]),
    );
    const choiceIds = new Set(
      controls.params.filter((param) => param.options).map((param) => param.id),
    );
    const shown = (entry: { showWhen?: TShowWhen }) =>
      isShownBy(entry.showWhen, standing, choiceIds);
    const palettes = (controls.palettes ?? []).filter(shown);
    const colours = (controls.colours ?? []).filter(shown);
    return palettes.length || colours.length
      ? { palettes, colours }
      : undefined;
  }, [controls, params]);
};

/** One palette of the scene's, on the listener's colours or its own. */
function Palette({
  lookId,
  palette,
}: {
  lookId: string;
  palette: IScenePackPalette;
}) {
  const { t, locale } = useTranslation();
  const chosen = useSceneColourChoice(lookId)?.palettes?.[palette.id];
  return (
    <StudioPalette
      label={resolveParamName(palette, locale)}
      value={chosen ?? palette}
      disabled={false}
      canReset={chosen !== undefined}
      resetsTo={t('graph.scene.ownControlsHint')}
      onChange={(value) => setScenePalette(lookId, palette.id, value, palette)}
      onCommit={(value) => setScenePalette(lookId, palette.id, value, palette)}
      onReset={() => setScenePalette(lookId, palette.id, palette, palette)}
    />
  );
}

/** One single colour of the scene's, the same way. */
function Colour({
  lookId,
  colour,
}: {
  lookId: string;
  colour: IScenePackColour;
}) {
  const { t, locale } = useTranslation();
  const chosen = useSceneColourChoice(lookId)?.colours?.[colour.id];
  return (
    <StudioColour
      label={resolveParamName(colour, locale)}
      value={chosen ?? colour.value}
      disabled={false}
      canReset={chosen !== undefined}
      resetsTo={t('graph.scene.ownControlsHint')}
      onChange={(value) =>
        setSceneColour(lookId, colour.id, value, colour.value)
      }
      onCommit={(value) =>
        setSceneColour(lookId, colour.id, value, colour.value)
      }
      onReset={() =>
        setSceneColour(lookId, colour.id, colour.value, colour.value)
      }
    />
  );
}

/**
 * What the scene on the graph is drawn in, for whoever is watching it: the
 * strips and wells its author has in the Studio, each kept for that scene on
 * this computer and each with its own way back (`sceneColourChoiceStore.ts`).
 * In the graph's View menu and in the app's own menu (Ivan, 2026-12-10).
 * Nothing for a scene that has no colours to give.
 */
export default function SceneColourControls({ lookId }: { lookId: string }) {
  const shown = useShownSceneColours(lookId);
  if (!shown) {
    return null;
  }
  return (
    <>
      {shown.colours.map((colour) => (
        <Colour
          key={`${lookId} ${colour.id}`}
          lookId={lookId}
          colour={colour}
        />
      ))}
      {shown.palettes.map((palette) => (
        <Palette
          key={`${lookId} ${palette.id}`}
          lookId={lookId}
          palette={palette}
        />
      ))}
    </>
  );
}

/** The same in the app's menu, under a heading of its own. */
export function ScenePictureColours({ lookId }: { lookId: string }) {
  const { t } = useTranslation();
  if (!useShownSceneColours(lookId)) {
    return null;
  }
  const title = t('graph.sceneColours.picture');
  return (
    <section className="scene-window-colours" aria-label={title}>
      <div className="scene-window-colours__head">
        <span className="scene-window-colours__title">{title}</span>
      </div>
      <SceneColourControls lookId={lookId} />
    </section>
  );
}
