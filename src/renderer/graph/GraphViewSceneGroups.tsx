/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useTranslation } from '../utils/I18nContext';
import { useOwnAmbient } from '../utils/sceneAmbientStore';
import { useSceneTintMode, useStudioTintSource } from '../utils/sceneTintStore';
import { isStoreLookId } from '../utils/storeGraphLooks';
import { Group, type TGroupProps } from './GraphViewMenuFrame';
import SceneAmbientMenu from './SceneAmbientMenu';
import SceneColourControls, {
  useShownSceneColours,
} from './SceneColourControls';
import SceneParamMenu, { useSceneMenuParams } from './SceneParamMenu';
import SceneResponseMenu from './SceneResponseMenu';
import SceneWindowColours from './SceneWindowColours';
import WindowColourChoice from './WindowColourChoice';

/**
 * Everything the scene on the graph lets its listener change, in Edit look
 * (`SceneLookMenu`): the Studio's own blocks, under the Studio's own names
 * and in its order, each folding on its own (Ivan, 2026-12-10: "with proper
 * collapsibles"). A block the scene has nothing for is not drawn.
 *
 * In two halves, a column each where the panel is wide enough (as wide as
 * the graph's bar, `SceneLookMenu`) and one after the other where it is not.
 */
export default function GraphViewSceneGroups({
  lookId,
  groupProps,
}: {
  lookId: string;
  groupProps: TGroupProps;
}) {
  const { t } = useTranslation();
  const hasControls = useSceneMenuParams(lookId).length > 0;
  const hasColours = useShownSceneColours(lookId) !== undefined;
  const hasElements = useOwnAmbient(lookId).length > 0;
  const tint = useSceneTintMode();
  // The Studio colours the window just now, so these would change nothing
  // on screen; the app's menu holds them and says why (`WindowLookSection`).
  const isHeldByStudio = useStudioTintSource() !== undefined;
  // A graph style lends the window nothing: the window's colours are its own.
  const lendsColours = !isStoreLookId(lookId);
  // With nothing for the second half, the answer to the music is it: the
  // panel's other half stood empty beside a long first one.
  const standsAlone = !hasElements && (isHeldByStudio || !lendsColours);
  const response = (
    <Group
      title={t('studio.settings.response')}
      // eslint-disable-next-line react/jsx-props-no-spreading -- three props of one group, named together
      {...groupProps(
        'sceneResponse',
        standsAlone || (!hasControls && !hasColours),
      )}
    >
      <SceneResponseMenu lookId={lookId} />
    </Group>
  );
  return (
    <div className="scene-look-menu__columns">
      <div className="scene-look-menu__column">
        {hasControls && (
          <Group
            title={t('studio.settings.controls')}
            // eslint-disable-next-line react/jsx-props-no-spreading -- three props of one group, named together
            {...groupProps('sceneControls', true)}
          >
            <SceneParamMenu lookId={lookId} />
          </Group>
        )}
        {hasColours && (
          <Group
            title={t('studioPalette.group')}
            // eslint-disable-next-line react/jsx-props-no-spreading -- three props of one group, named together
            {...groupProps('sceneColours', !hasControls)}
          >
            <div className="graph-view-menu__own">
              <SceneColourControls lookId={lookId} />
            </div>
          </Group>
        )}
        {!standsAlone && response}
      </div>
      <div className="scene-look-menu__column">
        {standsAlone && response}
        {hasElements && (
          <Group
            title={t('studio.settings.ambient')}
            // eslint-disable-next-line react/jsx-props-no-spreading -- three props of one group, named together
            {...groupProps('sceneElements')}
          >
            <SceneAmbientMenu lookId={lookId} />
          </Group>
        )}
        {!isHeldByStudio && lendsColours && (
          <Group
            title={t('graph.sceneTint.label')}
            // eslint-disable-next-line react/jsx-props-no-spreading -- three props of one group, named together
            {...groupProps('sceneWindow')}
          >
            <WindowColourChoice />
            {tint !== 'off' && (
              <div className="graph-view-menu__own">
                <SceneWindowColours />
              </div>
            )}
          </Group>
        )}
      </div>
    </div>
  );
}
