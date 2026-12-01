import { useCallback, useRef, useState } from 'react';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { rescanStudioProjects } from './studioStore';

/**
 * Looking for projects that appeared in the projects folder without
 * FluidEQ's knowing (Ivan, 2026-11-29: "add option to refresh the list or
 * find scan new things"): one FluidWallpapers made, one copied in, one made
 * on another computer and synced. The picker looks every time it opens - a
 * scan of his OneDrive folder took 6 to 10 ms - and its footer has the
 * button that looks again and says what it found.
 *
 * The rows on the list stay as they are while it looks: the scan's new rows
 * join them when it answers, and nothing on the list is taken away.
 */

type TScan =
  | { phase: 'idle' }
  | { phase: 'scanning' }
  | { phase: 'done'; added: number; asked: boolean };

export interface IProjectRescan {
  scan: TScan;
  /** Looks again; `asked` when the member pressed for it. */
  run: (asked: boolean) => void;
}

export function useProjectRescan(): IProjectRescan {
  const [scan, setScan] = useState<TScan>({ phase: 'idle' });
  // One scan at a time. A press while the picker's own scan is out is
  // answered by that scan, said aloud as the press's answer.
  const running = useRef(false);
  const asked = useRef(false);
  const run = useCallback((byPress: boolean) => {
    asked.current = asked.current || byPress;
    if (running.current) {
      return;
    }
    const pending = rescanStudioProjects();
    if (!pending) {
      asked.current = false;
      return;
    }
    running.current = true;
    setScan({ phase: 'scanning' });
    const settle = async () => {
      // A scan that could not run found nothing; the next opening tries again.
      const added = await pending.catch(() => 0);
      setScan({ phase: 'done', added, asked: asked.current });
      running.current = false;
      asked.current = false;
    };
    settle().catch(() => undefined);
  }, []);
  return { scan, run };
}

/**
 * The footer's button, beside "Open a folder…" and dressed as it is: its
 * arrows turn while the scan is out, and its words say what was found, or
 * that nothing was when the member asked. It stays in the menu, which stays
 * open: what it brings is new rows in the list above it.
 */
export function StudioProjectsRescan({ scan, run }: IProjectRescan) {
  const { t } = useTranslation();
  const scanning = scan.phase === 'scanning';
  let label = t('studio.project.rescan');
  if (scanning) {
    label = t('studio.project.rescanning');
  } else if (scan.phase === 'done' && scan.added === 1) {
    label = t('studio.project.rescanOne');
  } else if (scan.phase === 'done' && scan.added > 1) {
    label = t('studio.project.rescanMany', { count: scan.added });
  } else if (scan.phase === 'done' && scan.asked) {
    label = t('studio.project.rescanNone');
  }
  return (
    <button
      type="button"
      className="rich-pick__action studio-projects__rescan"
      title={t('studio.project.rescanHint')}
      // Not `disabled`: a disabled button drops the focus a keyboard press
      // left on it, and leaves the menu's arrow walk.
      aria-disabled={scanning}
      aria-busy={scanning}
      onClick={() => {
        if (!scanning) {
          run(true);
        }
      }}
    >
      <Glyph
        name="refresh"
        className={scanning ? 'studio-projects__rescan-turn' : undefined}
      />
      <span className="studio-projects__rescan-label" aria-live="polite">
        {label}
      </span>
    </button>
  );
}
