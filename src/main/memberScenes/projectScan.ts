import { findScenesInside, holdsScene } from './projectFolders';
import { isLookInside, sameFolder, type IProjectList } from './studioProjects';

/**
 * The scenes that appeared since the list was made, in the places the
 * member keeps them: the projects folder, and every listed folder that is
 * itself no scene but a folder of them (one opened before its scenes were
 * made, or one another computer fills through a synced drive). Ivan,
 * 2026-11-29: "find scan new things" - a project FluidWallpapers made, one
 * copied in, or one made on another PC reached the list only through "Open
 * a folder", one at a time.
 *
 * Measured on his OneDrive projects folder (51 folders, 46 scenes): 6 to
 * 10 ms, so the picker scans on every opening as well as on its button.
 * A scene opened to look inside is FluidEQ's copy, never a place to look.
 */
const findNewScenes = async (
  list: IProjectList,
  projectsRoot: string,
): Promise<string[]> => {
  const places = [
    projectsRoot,
    ...list.projects
      .filter((project) => !isLookInside(project))
      .map((project) => project.folder),
  ];
  const containers = await Promise.all(
    places.map(async (place) => ((await holdsScene(place)) ? [] : [place])),
  );
  const found = await Promise.all(containers.flat().map(findScenesInside));
  return found
    .flat()
    .filter(
      (folder) =>
        !list.projects.some((project) => sameFolder(project.folder, folder)),
    );
};

export default findNewScenes;
