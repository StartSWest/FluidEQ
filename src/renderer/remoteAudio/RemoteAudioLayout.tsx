/* FluidEQ — GPL-3.0-or-later */
import type { ReactNode } from 'react';
import type { ILibraryRailWidth } from '../library/LibraryRailSplitter';
import { useTranslation } from '../utils/I18nContext';
import StudioRail from '../widgets/StudioRail';
import '../styles/RemoteAudio.scss';

/**
 * Where the mix rail's dragged width is remembered (`useRailWidth`): a width
 * of the page's own.
 */
export const SHARE_RAIL_WIDTH_KEY = 'fluideq.shareRailWidth';

/** Where the rail's pin is remembered (`useRailPinned`). */
export const SHARE_RAIL_PINNED_KEY = 'fluideq.shareRailPinned';

interface IRemoteAudioLayoutProps {
  /** The rail's width and its drag (`useRailWidth`). */
  rail: ILibraryRailWidth;
  /** Whether the rail is pinned open or folded to its mute buttons. */
  isPinned: boolean;
  onPinnedChange: (next: boolean) => void;
  /** Your mix: the faders, each led by its mute button. */
  mix: ReactNode;
  /** The output the mix plays through, after the faders. */
  output: ReactNode;
  /** The page's head, the group, the notices and the page's own words. */
  children: ReactNode;
}

/**
 * SHARE AUDIO, LAID OUT AS THE LIBRARY IS (Ivan, 2026-11-19: "clean, clear,
 * without so many lines and borders, the way the Library is, with the left
 * panel as it is there, resizable, and togglable").
 *
 * One card, the page's: the mix down the studio rail (the one the DSP page
 * stands on - the Library's hairline, splitter and width memory, and the
 * page's name in its head), and the group beside it on the card's own floor.
 *
 * It folds as every other page's rail does (Ivan, 2026-12-17: "add the
 * collapse toggle Share Audio does not have, the left panel collapsible"),
 * to a column of the faders' mute buttons, and opens over the page under the
 * pointer with the faders whole (`RemoteAudio.scss`).
 */
const RemoteAudioLayout = ({
  rail,
  isPinned,
  onPinnedChange,
  mix,
  output,
  children,
}: IRemoteAudioLayoutProps) => {
  const { t } = useTranslation();
  return (
    <section className="remote-audio" aria-labelledby="remote-audio-title">
      <StudioRail
        rail={rail}
        isPinned={isPinned}
        onPinnedChange={onPinnedChange}
        heading={t('tabs.share')}
      >
        {/* The page's name heads the rail, as every page with one names
            itself; the mix is the group it holds. */}
        <span className="studio-rail__lead" aria-hidden="true">
          {t('remoteAudio.group.mix')}
        </span>
        {mix}
        <div className="remote-audio__rail-foot">{output}</div>
      </StudioRail>
      <div className="remote-audio__main">{children}</div>
    </section>
  );
};

export default RemoteAudioLayout;
