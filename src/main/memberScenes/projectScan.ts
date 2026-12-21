import {
  isFluidWallpapersProject,
  type IFluidWallpapersStudio,
} from './fluidWallpapersStudio';
import { findScenesBelow, holdsScene } from './projectFolders';
import {
  isForgotten,
  isLookInside,
  sameFolder,
  type IProjectList,
} from './studioProjects';

/**
 * The scenes that appeared since the list was made, in the places the
 * member keeps them (Ivan, 2026-11-29: "find scan new things"): the projects
 * folder, the folders of projects they opened, and every listed folder that is
 * itself no scene but a folder of them. What is FluidWallpapers' is left to
 * its own Studio wherever it is met (`isFluidWallpapersProject`).
 *
 * Measured on his OneDrive projects folder (51 folders, 46 scenes): 6 to
 * 10 ms, so the picker scans on every opening as well as on its button.
 * A scene opened to look inside is FluidEQ's copy, never a place to look,
 * and a folder the member took off the list is never put back by a scan.
 */
export interface IProjectScan {
  /** The folders of the scenes not on the list. */
  found: string[];
  /**
   * Listed "projects" that are folders of projects - no scene of their own,
   * scenes below them - to be kept as folders of projects instead
   * (`withRoots`), each with the first of its own scenes.
   */
  roots: { folder: string; first: string }[];
}

const NO_FLUIDWALLPAPERS: Pick<IFluidWallpapersStudio, 'roots'> = { roots: [] };

const findNewProjects = async (
  list: IProjectList,
  projectsRoot: string,
  fluidWallpapers: Pick<IFluidWallpapersStudio, 'roots'> = NO_FLUIDWALLPAPERS,
): Promise<IProjectScan> => {
  const listedOwn = list.projects
    .filter((project) => !isLookInside(project))
    .map((project) => project.folder);
  // A listed folder with no scene of its own may be a folder of them.
  const notScenes = (
    await Promise.all(
      listedOwn.map(async (folder) =>
        (await holdsScene(folder)) ? undefined : folder,
      ),
    )
  ).filter((folder): folder is string => folder !== undefined);
  const places = [projectsRoot, ...(list.roots ?? []), ...notScenes];
  const below = await Promise.all(places.map(findScenesBelow));
  const fromPlace = new Map(
    places.map((place, index) => [place, below[index] ?? []]),
  );

  const isListed = (folder: string) =>
    list.projects.some((project) => sameFolder(project.folder, folder));
  const found = below
    .flat()
    .filter(
      (folder, index, all) =>
        !isListed(folder) &&
        !isForgotten(list, folder) &&
        !isFluidWallpapersProject({ folder }, fluidWallpapers, projectsRoot) &&
        all.findIndex((other) => sameFolder(other, folder)) === index,
    );
  const roots = notScenes.flatMap((folder) => {
    const [first] = fromPlace.get(folder) ?? [];
    return first ? [{ folder, first }] : [];
  });
  return { found, roots };
};

export default findNewProjects;
