import type { TranslationKey } from 'common/i18n';
import type { IMemberSceneSummary } from 'main/memberScenes/store';
import { getGraphLookId, setGraphLook } from '../utils/graphStyle';
import { officialStoodInFor } from '../utils/memberScenes';
import { getUsableScenes } from '../utils/scenePacks';
import { addStudioSceneToLooks } from './studioStore';
import type { ISharingNotice } from './useStudioSharing';

/**
 * Keeping the Studio's scene in the member's looks, and from there on the
 * graph. Pressed again after more saves, the look is brought up to date: a
 * maker's own scene plays everywhere for them, published or not (Ivan,
 * 2026-10-21: "no need to publish to run on grahp").
 */
export default function useStudioKeep(
  name: string,
  notify: (notice: ISharingNotice) => void,
  /** Brings the EQ page and its graph forward (`CommunityPanel`). */
  showGraph: () => void,
) {
  const keep = (kept: (scene: IMemberSceneSummary) => void) => {
    // A new object on every press, so keeping again shows the toast again.
    // Each failure in its own words: one line for all of them told a member
    // who was signed out, or whose save failed, that the scene did not play.
    const failed = () => notify({ ok: false, key: 'studio.notice.saveFailed' });
    const said: Partial<Record<string, TranslationKey>> = {
      'signed-out': 'studio.notice.signedOut',
      'no-build': 'studio.notice.addFailed',
    };
    return addStudioSceneToLooks()
      .then((outcome) => {
        if (outcome.ok) {
          // Added the first time, updated every time after: the same press
          // brings the look to the version on the stage.
          notify({
            ok: true,
            key: outcome.updated
              ? 'studio.notice.updated'
              : 'studio.notice.added',
            vars: { name },
          });
          kept(outcome.scene);
        } else if (outcome.reason === 'inspect-only') {
          notify({ ok: false, key: 'studio.inspect.locked' });
        } else {
          notify({
            ok: false,
            key: said[outcome.reason] ?? 'studio.notice.saveFailed',
          });
        }
        return undefined;
      })
      .catch(failed);
  };

  // A member's own scene keeps its look id through every keep, so a graph
  // playing it takes the new copy by itself. A copy of one of FluidEQ's own
  // scenes kept by its publisher is listed in FluidEQ's row's place
  // (`withoutOfficialCopies`) under a look id of its own, so a graph playing
  // FluidEQ's version is moved onto the copy, or it would go on playing the
  // published version beside a press that said the looks were updated.
  const add = () => {
    keep((scene) => {
      const stoodFor = officialStoodInFor(scene, getUsableScenes());
      if (stoodFor && getGraphLookId() === stoodFor.lookId) {
        setGraphLook(scene.lookId);
      }
    });
  };

  // The version on the stage, kept or brought up to date in the looks, then
  // chosen on the graph and the graph shown: the gallery's own Play on the
  // graph (`ScenePage`), so trying a scene where it will be seen is one
  // press instead of three. A keep that fails leaves the graph as it was.
  const play = () => {
    keep((scene) => {
      setGraphLook(scene.lookId);
      showGraph();
    });
  };

  return { add, play };
}
