/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { ipcRenderer } from 'electron';
import type {
  TGalleryAddOutcome,
  TGalleryListOutcome,
  TGalleryPreviewOutcome,
  TGalleryVersionsOutcome,
} from './ipc/plusGallery';
import type {
  TMineOutcome,
  TPublishedSettingsOutcome,
  TUnpublishOutcome,
} from './ipc/plusPublishing';
import type { IGalleryQuery, TReportReason } from '../common/plusGallery';
import type { IGalleryClip } from './plus/galleryClip';
import type { IPublicScene } from '../common/publicScenes';
import type { TPlusProfileResult } from './ipc/plusProfile';
import type { IPlusProfile, THandleAvailability } from '../common/plusProfile';

/**
 * The Plus gallery and a member's profile. The server decides who may do
 * what.
 */

// The Plus gallery. Scenes are named by author and scene id, never by a path.
const listGallery = (query: IGalleryQuery) =>
  ipcRenderer.invoke(
    'plus-gallery-list',
    query,
  ) as Promise<TGalleryListOutcome>;

const galleryPicture = (
  authorId: string,
  sceneId: string,
  version: number,
  revision?: string,
) =>
  ipcRenderer.invoke(
    'plus-gallery-picture',
    authorId,
    sceneId,
    version,
    revision,
  ) as Promise<string | undefined>;

const previewGalleryScene = (
  authorId: string,
  sceneId: string,
  version: number,
  revision?: string,
) =>
  ipcRenderer.invoke(
    'plus-gallery-preview',
    authorId,
    sceneId,
    version,
    revision,
  ) as Promise<TGalleryPreviewOutcome>;

/** A published scene's ten-second clip, or nothing (`plusGalleryClip.ts`). */
const galleryClip = (
  authorId: string,
  sceneId: string,
  version: number,
  revision?: string,
) =>
  ipcRenderer.invoke(
    'plus-gallery-clip',
    authorId,
    sceneId,
    version,
    revision,
  ) as Promise<IGalleryClip | undefined>;

const addGalleryScene = (
  authorId: string,
  sceneId: string,
  version: number,
  revision?: string,
) =>
  ipcRenderer.invoke(
    'plus-gallery-add',
    authorId,
    sceneId,
    version,
    revision,
  ) as Promise<TGalleryAddOutcome>;

const reportGalleryScene = (
  authorId: string,
  sceneId: string,
  reason: TReportReason,
) =>
  ipcRenderer.invoke(
    'plus-gallery-report',
    authorId,
    sceneId,
    reason,
  ) as Promise<boolean>;

/** A scene's versions on the server, newest first, with what changed in each. */
const galleryVersions = (authorId: string, sceneId: string) =>
  ipcRenderer.invoke(
    'plus-gallery-versions',
    authorId,
    sceneId,
  ) as Promise<TGalleryVersionsOutcome>;

/**
 * The gallery's catalog changed (`plus/sceneCatalog.ts`): a publication, an
 * update, a takedown or the hour's counts. The lists ask again, and are
 * answered from the new copy on this computer.
 */
const onGalleryCatalogChanged = (listener: () => void) => {
  const wrapped = () => listener();
  ipcRenderer.on('plus-gallery-catalog-changed', wrapped);
  return () => {
    ipcRenderer.removeListener('plus-gallery-catalog-changed', wrapped);
  };
};

const myPublishedScenes = () =>
  ipcRenderer.invoke('plus-gallery-mine') as Promise<TMineOutcome>;

/** Where the open Studio project's settings stood when it was last published. */
const publishedStudioSettings = () =>
  ipcRenderer.invoke(
    'studio-published-settings',
  ) as Promise<TPublishedSettingsOutcome>;

const unpublishScene = (sceneId: string) =>
  ipcRenderer.invoke(
    'plus-gallery-unpublish',
    sceneId,
  ) as Promise<TUnpublishOutcome>;

// The member's name on the board and in the gallery: read it, choose it, or
// change it. A result rather than a throw, so "that handle is taken" survives
// the bridge.
const plusProfile = () =>
  ipcRenderer.invoke('plus-profile') as Promise<
    TPlusProfileResult<IPlusProfile | null>
  >;
const plusCreateProfile = (handle: string, displayName: string) =>
  ipcRenderer.invoke('plus-create-profile', handle, displayName) as Promise<
    TPlusProfileResult<IPlusProfile>
  >;
const plusUpdateProfile = (handle: string, displayName: string) =>
  ipcRenderer.invoke('plus-update-profile', handle, displayName) as Promise<
    TPlusProfileResult<IPlusProfile>
  >;
const plusHandleAvailability = (handle: string) =>
  ipcRenderer.invoke('plus-handle-availability', handle) as Promise<
    TPlusProfileResult<THandleAvailability>
  >;

/**
 * Signed out: the gallery's public posters and clips (`ipc/plusPublicScenes.ts`),
 * a scene named by its author and id and its files by the catalog alone.
 */
const publicScenes = (limit: number) =>
  ipcRenderer.invoke('plus-public-scenes', limit) as Promise<IPublicScene[]>;
const publicScenePoster = (authorId: string, sceneId: string) =>
  ipcRenderer.invoke('plus-public-poster', authorId, sceneId) as Promise<
    string | undefined
  >;
const publicSceneClip = (authorId: string, sceneId: string) =>
  ipcRenderer.invoke('plus-public-clip', authorId, sceneId) as Promise<
    IGalleryClip | undefined
  >;

const plusBridge = {
  listGallery,
  galleryPicture,
  previewGalleryScene,
  galleryClip,
  publicScenes,
  publicScenePoster,
  publicSceneClip,
  addGalleryScene,
  reportGalleryScene,
  galleryVersions,
  onGalleryCatalogChanged,
  myPublishedScenes,
  publishedStudioSettings,
  unpublishScene,
  plusProfile,
  plusCreateProfile,
  plusUpdateProfile,
  plusHandleAvailability,
};

export default plusBridge;
