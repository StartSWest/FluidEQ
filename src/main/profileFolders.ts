import fs from 'fs';
import path from 'path';
import { PRESET_BASELINES_DIR, PRESETS_DIR } from './flush';

/**
 * Every folder profiles are kept in: the two roots and each output's own
 * folder under them (`profileStore.ts`), for the launch's sweep of saves an
 * earlier run was killed in the middle of (`onlyCopy.ts`). A root that is not
 * there yet has no folders under it.
 */
const profileFolders = (userDataDir: string): string[] =>
  [PRESETS_DIR, PRESET_BASELINES_DIR].flatMap((name) => {
    const root = path.join(userDataDir, name);
    try {
      return [
        root,
        ...fs
          .readdirSync(root, { withFileTypes: true })
          .filter((entry) => entry.isDirectory())
          .map((entry) => path.join(root, entry.name)),
      ];
    } catch {
      return [];
    }
  });

export default profileFolders;
