import { SceneMarkPaths } from '../icons/SceneMark';
import CoinGlyph from '../plus/CoinGlyph';

export type TCommunityGlyph =
  | 'general'
  | 'looks'
  | 'feature-requests'
  | 'send'
  | 'arrow-up'
  | 'chevron-left'
  | 'chevron-right'
  | 'history'
  | 'arrow-mark'
  | 'text-mark'
  | 'crop'
  | 'stop'
  | 'report'
  | 'delete'
  | 'lock'
  | 'mention'
  | 'crown'
  | 'headphones'
  | 'calendar'
  | 'shield'
  | 'card'
  | 'person'
  | 'upload'
  | 'monitor'
  | 'server'
  | 'mail'
  | 'refresh'
  | 'studio'
  | 'heart'
  | 'plus'
  | 'add'
  | 'credit'
  | 'payout'
  | 'folder'
  | 'copy'
  | 'check'
  | 'download'
  | 'close'
  | 'camera'
  | 'alert'
  | 'image'
  | 'expand'
  | 'previous'
  | 'next'
  | 'zoom-in'
  | 'zoom-out'
  | 'compact'
  | 'more'
  | 'fit'
  | 'pin'
  | 'rail-collapse'
  | 'pane-collapse'
  | 'lighting'
  | 'gift'
  | 'music'
  | 'calm'
  | 'graph-play'
  | 'link'
  | 'sign-out'
  | 'eye'
  | 'eye-off'
  | 'store'
  | 'rack'
  | 'graph-style'
  | 'knob'
  | 'slider'
  | 'wave'
  | 'meter'
  | 'theme'
  | 'player'
  | 'star'
  | 'open-out';

interface IGlyphProps {
  name: TCommunityGlyph;
  className?: string;
}

/**
 * The Plus tab's small pictures, shared by the forum and the Account panel:
 * the places in the rail, one per part of a score, the actions, and the few
 * the Plus terms need for their sections. Hand-drawn on a 20-unit grid,
 * stroked in `currentColor`, so each one takes the row's own state — dim at
 * rest, lit when active — the way the look picker's icons do.
 */
export default function Glyph({ name, className }: IGlyphProps) {
  // The credit is the 3D coin everywhere it appears (Ivan, 2026-11-13).
  if (name === 'credit') {
    return <CoinGlyph className={className} />;
  }
  const path = (() => {
    switch (name) {
      case 'general':
        // Two overlapping speech bubbles.
        return (
          <>
            <path d="M3 4.5h9a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H8l-3 2.5V12.5H3a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2Z" />
            <path d="M14 8h3a2 2 0 0 1 2 2v3.5a2 2 0 0 1-2 2h-1v2.2L13.3 15.5H11" />
          </>
        );
      case 'store':
        // A shopping bag: the Store.
        return (
          <>
            <path d="M4 7.5h12l-.9 9a1.6 1.6 0 0 1-1.6 1.5H6.5a1.6 1.6 0 0 1-1.6-1.5Z" />
            <path d="M7.4 7.5V6a2.6 2.6 0 0 1 5.2 0v1.5" />
          </>
        );
      case 'rack':
        // A rack unit: its plate, a screw at two corners, a row of controls.
        return (
          <>
            <rect x="2.5" y="5" width="15" height="10" rx="1.5" />
            <circle cx="5" cy="7.5" r="0.6" />
            <circle cx="15" cy="7.5" r="0.6" />
            <path d="M6.5 12h7" />
          </>
        );
      case 'theme':
        // A window half dark, half light.
        return (
          <>
            <circle cx="10" cy="10" r="7" />
            <path
              d="M10 3a7 7 0 0 0 0 14Z"
              fill="currentColor"
              opacity="0.45"
            />
          </>
        );
      case 'graph-style':
        // The graph's curve over its grid: a style it is drawn in.
        return (
          <>
            <path d="M3 15.5h14M3 10h14M3 4.5h14" opacity="0.4" />
            <path d="M3 13c2.4 0 3-6 5.5-6s3 6.5 5.5 6.5c1.4 0 2.2-1.6 3-3" />
          </>
        );
      case 'knob':
        // A dial and its pointer, its scale round it.
        return (
          <>
            <circle cx="10" cy="10.5" r="4.6" />
            <path d="M10 10.5 12.4 7.9" />
            <path d="M4.6 15.6a7.2 7.2 0 1 1 10.8 0" opacity="0.55" />
          </>
        );
      case 'slider':
        // Two rails, each with its handle.
        return (
          <>
            <path d="M7 3.5v13M13 3.5v13" opacity="0.55" />
            <rect x="4.8" y="10" width="4.4" height="3" rx="1" />
            <rect x="10.8" y="5.5" width="4.4" height="3" rx="1" />
          </>
        );
      case 'wave':
        // The title bar's trace: a wave across.
        return (
          <path d="M2.5 10c1.6-5 3.2-5 4.8 0s3.2 5 4.8 0 2.4-3.6 3.6-1.8" />
        );
      case 'meter':
        // Two channels, each lit to its level.
        return (
          <>
            <path d="M7 3.5v13M13 3.5v13" opacity="0.4" />
            <rect x="5.4" y="9.5" width="3.2" height="7" rx="0.8" />
            <rect x="11.4" y="6" width="3.2" height="10.5" rx="0.8" />
          </>
        );
      case 'open-out':
        // An arrow leaving a box: this starts another program.
        return <path d="M15.5 11.5v4h-11v-11h4M12 3.5h4.5V8M16.5 3.5 10 10" />;
      case 'star':
        // What is new and chosen most.
        return (
          <path d="m10 3 2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 13.8 5.8 16l.8-4.7L3.2 8l4.7-.7Z" />
        );
      case 'studio':
        // A brush at work, and the spark of the thing it is making.
        return (
          <>
            <path d="M3.5 16.5 4 13l8.6-8.6a1.9 1.9 0 0 1 2.7 2.7L6.7 15.7Z" />
            <path d="M11.2 5.8l2.9 2.9" opacity="0.6" />
            <path d="M16 12.5v4.5M13.75 14.75h4.5" />
          </>
        );
      case 'looks':
        // THE scene mark: a small spectrum, four bars under a curve.
        return <SceneMarkPaths />;
      case 'feature-requests':
        // A lit bulb.
        return (
          <>
            <path d="M6.5 8.5a3.5 3.5 0 1 1 7 0c0 1.6-1 2.4-1.6 3.2-.4.5-.5 1-.5 1.6H8.6c0-.6-.1-1.1-.5-1.6C7.5 10.9 6.5 10.1 6.5 8.5Z" />
            <path d="M8.5 16h3M9 18h2" />
            <path d="M10 2v1.4M4.2 5.5l1 .8M15.8 5.5l-1 .8" opacity="0.6" />
          </>
        );
      case 'send':
        return <path d="M3 10 17 3l-3.5 14-4-5.5L3 10Zm6.5 1.5L17 3" />;
      case 'chevron-left':
        // Back one: a showcase's or a list's previous piece.
        return <path d="M12.5 4.5 7 10l5.5 5.5" />;
      case 'chevron-right':
        return <path d="M7.5 4.5 13 10l-5.5 5.5" />;
      case 'arrow-up':
        // Up and away: a message leaving, as chat apps draw Send.
        return <path d="M10 16V4.5M5 9.5l5-5 5 5" />;
      case 'history':
        // A clock turned back: what was before.
        return (
          <>
            <path d="M3.8 10a6.2 6.2 0 1 0 1.9-4.5" />
            <path d="M3.5 3.6v3h3" />
            <path d="M10 6.6V10l2.4 1.6" />
          </>
        );
      case 'arrow-mark':
        // An arrow drawn on a picture, pointing up and to the right.
        return <path d="M4.5 15.5 15 5M8.5 5H15v6.5" />;
      case 'text-mark':
        // A letter T: words written on a picture.
        return <path d="M4.5 5h11M10 5v11" />;
      case 'crop':
        // Two corner brackets crossing: the part of a picture kept.
        return <path d="M6 2.5V14h11.5M2.5 6H14v11.5" />;
      case 'stop':
        // A filled square: what is running ends here.
        return (
          <rect
            x="5.5"
            y="5.5"
            width="9"
            height="9"
            rx="1.8"
            fill="currentColor"
          />
        );
      case 'report':
        // A flag.
        return <path d="M5 17V3.5h9l-2 3.5 2 3.5H5" />;
      case 'delete':
        return <path d="M4 6h12M8 6V4h4v2M6 6l.8 10h6.4L14 6" />;
      case 'lock':
        return (
          <>
            <path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" />
            <rect x="4.5" y="9" width="11" height="8" rx="1.8" />
          </>
        );
      case 'crown':
        // Three points, a band, and a jewel on the middle one.
        return (
          <>
            <path d="M3 15 2 6.5l4.6 3.4L10 4.5l3.4 5.4L18 6.5 17 15Z" />
            <path d="M3.5 17.5h13" />
          </>
        );
      case 'mention':
        return (
          <>
            <circle cx="10" cy="10" r="3" />
            <path d="M13 10v1.2a1.8 1.8 0 0 0 3.6 0V10a6.6 6.6 0 1 0-2.6 5.3" />
          </>
        );
      case 'headphones':
        // The band and two cups: listening.
        return (
          <>
            <path d="M3.5 13v-2.5a6.5 6.5 0 0 1 13 0V13" />
            <rect x="2.5" y="12" width="3.5" height="5.5" rx="1.4" />
            <rect x="14" y="12" width="3.5" height="5.5" rx="1.4" />
          </>
        );
      case 'calendar':
        // A page with a tick: a day that counted.
        return (
          <>
            <rect x="3" y="4.5" width="14" height="12.5" rx="2" />
            <path d="M3 8.5h14M7 2.5v4M13 2.5v4" />
            <path d="M7.2 12.6l1.9 1.9 3.7-3.8" />
          </>
        );
      case 'shield':
        // A shield with a tick: checked, protected.
        return (
          <>
            <path d="M10 2.5 16 5v4.8c0 3.6-2.5 6.4-6 7.7-3.5-1.3-6-4.1-6-7.7V5Z" />
            <path d="M7.3 10.2 9.2 12l3.6-3.8" />
          </>
        );
      case 'card':
        return (
          <>
            <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
            <path d="M2.5 8.5h15M5.5 12.5h3" />
          </>
        );
      case 'person':
        return (
          <>
            <circle cx="10" cy="7" r="3.2" />
            <path d="M3.8 17c.8-3.2 3.2-5 6.2-5s5.4 1.8 6.2 5" />
          </>
        );
      case 'upload':
        // An arrow leaving a tray: what is sent.
        return (
          <>
            <path d="M10 13V3.5M5.8 7.6 10 3.5l4.2 4.1" />
            <path d="M3.5 12.5v2.5A1.5 1.5 0 0 0 5 16.5h10a1.5 1.5 0 0 0 1.5-1.5v-2.5" />
          </>
        );
      case 'monitor':
        // The computer: what stays on it.
        return (
          <>
            <rect x="2.5" y="3.5" width="15" height="10" rx="1.8" />
            <path d="M7 17h6M10 13.5V17" />
          </>
        );
      case 'server':
        // The database: a stack of discs, the middle seam lighter.
        return (
          <>
            <ellipse cx="10" cy="4.8" rx="6" ry="2.3" />
            <path d="M4 4.8v10.4c0 1.3 2.7 2.3 6 2.3s6-1 6-2.3V4.8" />
            <path d="M4 10c0 1.3 2.7 2.3 6 2.3s6-1 6-2.3" opacity="0.6" />
          </>
        );
      case 'mail':
        return (
          <>
            <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
            <path d="M3.2 5.6 10 11l6.8-5.4" />
          </>
        );
      case 'heart':
        // A like on a member's scene.
        return (
          <path d="M10 16.8S3.2 12.6 3.2 7.6a3.5 3.5 0 0 1 6.8-1.2 3.5 3.5 0 0 1 6.8 1.2c0 5-6.8 9.2-6.8 9.2Z" />
        );
      case 'add':
        // One more of something: the plain plus, where Plus's own mark would
        // read as the subscription.
        return <path d="M10 4v12M4 10h12" />;
      case 'plus':
        // A spark with a small plus beside it: Plus, and what is in it.
        return (
          <>
            <path d="M9 2.5Q9.8 7.7 15 8.5 9.8 9.3 9 14.5 8.2 9.3 3 8.5 8.2 7.7 9 2.5Z" />
            <path d="M15.5 13v4.5M13.25 15.25h4.5" opacity="0.7" />
          </>
        );
      case 'payout':
        // A creator paid: a banknote, and the arrow it leaves by.
        return (
          <>
            <rect x="2.5" y="3.5" width="15" height="9.5" rx="1.6" />
            <circle cx="10" cy="8.25" r="2.1" opacity="0.7" />
            <path d="M5.4 8.25h.01M14.6 8.25h.01" />
            <path d="M5 16.5h9.5M12.3 14.4l2.2 2.1-2.2 2.1" />
          </>
        );
      case 'folder':
        // A project folder in the Studio.
        return (
          <path d="M2.5 6.2A1.7 1.7 0 0 1 4.2 4.5h3.4l1.7 1.8h6.5a1.7 1.7 0 0 1 1.7 1.7v6.8a1.7 1.7 0 0 1-1.7 1.7H4.2a1.7 1.7 0 0 1-1.7-1.7Z" />
        );
      case 'refresh':
        return (
          <>
            <path d="M16 10a6 6 0 1 1-1.8-4.3" />
            <path d="M16.2 3.2v3.3h-3.3" />
          </>
        );
      case 'copy':
        // Two sheets: the one you have, and the copy of it.
        return (
          <>
            <rect x="7" y="7" width="10" height="10" rx="1.8" />
            <path d="M13 4.5A1.5 1.5 0 0 0 11.5 3H4.5A1.5 1.5 0 0 0 3 4.5v7A1.5 1.5 0 0 0 4.5 13" />
          </>
        );
      case 'check':
        return <path d="M4 10.5 8 14.5 16 6" />;
      case 'download':
        // An arrow into a tray: what comes in.
        return (
          <>
            <path d="M10 3.5V13M5.8 8.9 10 13l4.2-4.1" />
            <path d="M3.5 12.5v2.5A1.5 1.5 0 0 0 5 16.5h10a1.5 1.5 0 0 0 1.5-1.5v-2.5" />
          </>
        );
      case 'close':
        return <path d="M5 5l10 10M15 5 5 15" />;
      case 'camera':
        // A camera: catching a scene's cover.
        return (
          <>
            <path d="M2.5 7.3A1.8 1.8 0 0 1 4.3 5.5h2.2l1.3-2h4.4l1.3 2h2.2a1.8 1.8 0 0 1 1.8 1.8v7.4a1.8 1.8 0 0 1-1.8 1.8H4.3a1.8 1.8 0 0 1-1.8-1.8Z" />
            <circle cx="10" cy="11" r="3.2" />
          </>
        );
      case 'alert':
        // An exclamation mark, for something that did not go through.
        return <path d="M10 4.5v7M10 15.2v.3" />;
      case 'player':
        // The compact player: a tall window, its play key and the row of
        // faders under it.
        return (
          <>
            <rect x="5" y="2.5" width="10" height="15" rx="2" />
            <path d="M8.8 5.8v3.4l2.8-1.7zM8 12v3M10 11.5v3.5M12 12.5v2.5" />
          </>
        );
      case 'image':
        // A framed picture: a sun over a hill.
        return (
          <>
            <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
            <circle cx="7.2" cy="8" r="1.5" />
            <path d="M3 15.5l4.6-4.6 2.9 2.9 2-2 4.5 4.2" />
          </>
        );
      case 'expand':
        // Two corners pulled apart: this opens larger.
        return (
          <path d="M11.5 3.5h5v5M16.5 3.5 11 9M8.5 16.5h-5v-5M3.5 16.5 9 11" />
        );
      case 'previous':
        return <path d="M12.5 4.5 7 10l5.5 5.5" />;
      case 'next':
        return <path d="M7.5 4.5 13 10l-5.5 5.5" />;
      case 'more':
        // Three dots in a row: more of what is here, behind a press.
        return (
          <g fill="currentColor" stroke="none">
            <circle cx="4.5" cy="10" r="1.5" />
            <circle cx="10" cy="10" r="1.5" />
            <circle cx="15.5" cy="10" r="1.5" />
          </g>
        );
      case 'compact':
        // Two arrows pressing onto one line: the same, in less room.
        return (
          <path d="M3 10h14M10 2.5v5M7.5 5 10 7.5 12.5 5M10 17.5v-5M7.5 15l2.5-2.5 2.5 2.5" />
        );
      case 'zoom-in':
        // A lens with a plus: closer.
        return (
          <>
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m12.6 12.6 4.4 4.4M6 8.5h5M8.5 6v5" />
          </>
        );
      case 'zoom-out':
        return (
          <>
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m12.6 12.6 4.4 4.4M6 8.5h5" />
          </>
        );
      case 'fit':
        // Four corners of a frame: all of it, in view.
        return (
          <path d="M3.5 7.5v-4h4M12.5 3.5h4v4M16.5 12.5v4h-4M7.5 16.5h-4v-4" />
        );
      case 'pin':
        // A push pin, head up and a little tilted: keep this where it is.
        return (
          <>
            <path d="M12.2 2.8 17.2 7.8M13.4 4 9.6 7.8l-3.3.6-1.1 1.1 5.3 5.3 1.1-1.1.6-3.3L16 6.6" />
            <path d="M7.9 12.1 3.3 16.7" />
          </>
        );
      case 'rail-collapse':
        // A panel with its side column, and a chevron folding it away.
        return (
          <>
            <rect x="3" y="3.5" width="14" height="13" rx="2.5" />
            <path d="M8 3.5v13M13.4 8 11.4 10l2 2" />
          </>
        );
      case 'pane-collapse':
        // The same panel with its lower band, and a chevron folding it down.
        return (
          <>
            <rect x="3" y="3.5" width="14" height="13" rx="2.5" />
            <path d="M3 12h14M8 6.6l2 2 2-2" />
          </>
        );
      case 'lighting':
        // A key cap giving off light: dynamic lighting.
        return (
          <>
            <rect x="3.5" y="9.5" width="13" height="8" rx="2" />
            <path d="M7.5 13.5h5" />
            <path
              d="M10 2.5v3M4.3 4.3l1.9 1.9M15.7 4.3l-1.9 1.9"
              opacity="0.7"
            />
          </>
        );
      case 'gift':
        // A wrapped box with its bow: Plus given, not bought.
        return (
          <>
            <rect x="3" y="7.5" width="14" height="3.5" rx="1" />
            <path d="M4.5 11v5.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V11" />
            <path d="M10 7.5v10" />
            <path
              d="M10 7.5C8.8 4.6 6 4 5.8 5.6 5.6 7 8 7.5 10 7.5c2 0 4.4-.5 4.2-1.9C14 4 11.2 4.6 10 7.5Z"
              opacity="0.8"
            />
          </>
        );
      case 'music':
        // A spectrum's bars at different heights: moving with the music. One
        // path per bar, so a place that animates it can move each on its own.
        return (
          <>
            <path d="M4 16v-3.5" />
            <path d="M8 16V7" />
            <path d="M12 16V3.5" />
            <path d="M16 16V9.5" />
          </>
        );
      case 'calm':
        // Two slow swells: moving gently, on its own.
        return (
          <>
            <path d="M2.5 8.5c2.5-2.2 5-2.2 7.5 0s5 2.2 7.5 0" />
            <path d="M2.5 13.5c2.5-2.2 5-2.2 7.5 0s5 2.2 7.5 0" opacity="0.7" />
          </>
        );
      case 'link':
        // Two links of a chain: this one goes where something else goes.
        return (
          <>
            <path d="M8.3 11.7l3.4-3.4" />
            <path d="M9.6 6.1l1.2-1.2a3.3 3.3 0 0 1 4.6 4.6l-1.2 1.2" />
            <path d="M10.4 13.9l-1.2 1.2a3.3 3.3 0 0 1-4.6-4.6l1.2-1.2" />
          </>
        );
      case 'graph-play':
        // A play triangle over the graph's curve: this scene, on the graph.
        return (
          <>
            <path d="M2 15.5c3-3.6 5.4-3.6 8-1.6s5 1.8 8-2" opacity="0.6" />
            <path d="M7 3.8v7.4l6-3.7Z" fill="currentColor" />
          </>
        );
      case 'sign-out':
        // Leaving: an arrow out through the open side of a door frame.
        return (
          <>
            <path d="M8 3.5H5A1.5 1.5 0 0 0 3.5 5v10A1.5 1.5 0 0 0 5 16.5h3" />
            <path d="M8.5 10h8M13.3 6.7 16.5 10l-3.2 3.3" />
          </>
        );
      case 'eye':
      case 'eye-off':
        // A password shown, or (struck through) hidden again.
        return (
          <>
            <path d="M2 10s3-5.5 8-5.5 8 5.5 8 5.5-3 5.5-8 5.5S2 10 2 10Z" />
            <circle cx="10" cy="10" r="2.4" />
            {name === 'eye-off' && <path d="M3.5 3.5l13 13" />}
          </>
        );
      default:
        return null;
    }
  })();
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {path}
    </svg>
  );
}
