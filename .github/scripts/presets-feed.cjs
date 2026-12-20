/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Community presets as files of their own: `presets.json` and
 * `gaming-presets.json` on the `discussions-data` branch, beside the
 * Forum's `discussions.json`.
 *
 * Ivan, 2026-11-30: "all community craps needs to be free via github". A
 * community preset is a post on the forum's Presets board that carries a
 * preset code; its 👍 count is its likes and its comments are its reviews.
 * FluidEQ reads this one file once a window's life (cached by ETag), sorts and
 * searches it itself, and asks no server of its own for any of it.
 *
 * Kept compact, because every FluidEQ downloads it: one entry per open post
 * with a code, the code itself (the whole preset, read by the app's strict
 * decoder), and the newest few comments cut short. Closed posts are left
 * out: closing a post is how its author takes it out of Community.
 *
 * Run by `.github/workflows/discussions-feed.yml` on what its GraphQL step
 * wrote (`raw.json`), and required by the app's tests
 * (`presetsFeedShape.test.ts`), so the file the app reads is pinned on both
 * sides.
 */

/**
 * The two boards Community lists, each with the code its posts carry (Ivan,
 * 2026-12-03, "build the gaming sharing"): a preset's on Presets
 * (`presetShareCode.ts`, FQP, the app's `PRESETS_BOARD`) and a whole Gaming
 * profile's on Gaming presets (`gamingShareCode.ts`, FQG, up to 12000
 * characters). The fenced block the app's posts put a code in comes first; a
 * code pasted bare anywhere in the post is taken when there is none. A board
 * only ever takes its own kind of code.
 */
const KINDS = {
  preset: {
    board: 'presets',
    fenced: /```fluideq-preset\s+(FQP\d{1,3}\.[A-Za-z0-9_-]{8,4000})\s*```/,
    bare: /(?:^|[^A-Za-z0-9_.-])(FQP\d{1,3}\.[A-Za-z0-9_-]{8,4000})(?![A-Za-z0-9_-])/,
  },
  gaming: {
    board: 'gaming-presets',
    fenced: /```fluideq-gaming\s+(FQG\d{1,3}\.[A-Za-z0-9_-]{8,12000})\s*```/,
    bare: /(?:^|[^A-Za-z0-9_.-])(FQG\d{1,3}\.[A-Za-z0-9_-]{8,12000})(?![A-Za-z0-9_-])/,
  },
};

/** The newest comments each entry carries: what the notes show at first. */
const LATEST = 3;
/** A comment's words, cut where the notes' few lines would cut them anyway. */
const TEXT_MAX = 280;
/** A title past this is somebody's paragraph, not a name. */
const TITLE_MAX = 120;

const isGiscus = (login) => login === 'giscus' || login === 'giscus[bot]';

const codeOfKind = (kind, text) => {
  if (typeof text !== 'string') {
    return null;
  }
  const fenced = kind.fenced.exec(text);
  if (fenced) {
    return fenced[1];
  }
  const bare = kind.bare.exec(text);
  return bare ? bare[1] : null;
};

const codeIn = (text) => codeOfKind(KINDS.preset, text);
const gamingCodeIn = (text) => codeOfKind(KINDS.gaming, text);

const short = (text, max) => {
  const flat = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  const chars = Array.from(flat);
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : flat;
};

const login = (author) =>
  typeof author?.login === 'string' && author.login !== ''
    ? author.login
    : 'ghost';

const comment = (node) => ({
  author: login(node.author),
  at: node.createdAt,
  text: short(node.bodyText, TEXT_MAX),
});

/**
 * One discussion as Community lists it, or null when it is not a community
 * preset: another board, closed, or no code in its opening post.
 *
 * A topic made through the website arrives authored by the giscus bot, the
 * person's post being its first comment (`discussions-feed.yml` says why):
 * that comment is the opening post here too, and its author the sharer.
 */
const entryOf = (kind, node) => {
  if (node?.category?.slug !== kind.board || node.closed === true) {
    return null;
  }
  const comments = node.comments?.nodes ?? [];
  const promoted = isGiscus(node.author?.login ?? '') && comments.length > 0;
  const opening = promoted ? comments[0] : null;
  const code = opening
    ? codeOfKind(kind, opening.bodyText)
    : (codeOfKind(kind, node.body) ?? codeOfKind(kind, node.bodyText));
  if (!code) {
    return null;
  }
  const said = (promoted ? comments.slice(1) : comments).filter(
    (one) => !one.isMinimized,
  );
  // Field names are the app's (`readForumPreset`), and only ever added to:
  // every FluidEQ already shipped reads them.
  return {
    post: node.number,
    title: short(node.title, TITLE_MAX),
    url: node.url,
    at: node.createdAt,
    author: login(opening ? opening.author : node.author),
    votes: node.votes?.totalCount ?? 0,
    replies: Math.max(0, (node.comments?.totalCount ?? 0) - (promoted ? 1 : 0)),
    labels: (node.labels?.nodes ?? [])
      .map((label) => label?.name)
      .filter((name) => typeof name === 'string'),
    code,
    latest: said
      .slice()
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, LATEST)
      .map(comment),
  };
};

/**
 * `raw.json` (`{ discussions }`) as one board's file, newest post first. Both
 * files keep the `presets` key: the app reads either with one reader
 * (`readPresetFeed`), and every FluidEQ shipped reads `presets.json` by it.
 */
const shapeKind = (kind, raw, generatedAt) => ({
  generatedAt,
  presets: (raw?.discussions ?? [])
    .map((node) => entryOf(kind, node))
    .filter((entry) => entry !== null)
    .sort((a, b) => String(b.at).localeCompare(String(a.at))),
});

/** `presets.json`: the Presets board. */
const shapePresets = (raw, generatedAt) =>
  shapeKind(KINDS.preset, raw, generatedAt);

/** `gaming-presets.json`: the Gaming presets board. */
const shapeGamingPresets = (raw, generatedAt) =>
  shapeKind(KINDS.gaming, raw, generatedAt);

module.exports = { shapePresets, shapeGamingPresets, codeIn, gamingCodeIn };

// Run by the workflow:
// `node presets-feed.cjs raw.json out/presets.json out/gaming-presets.json`.
if (require.main === module) {
  const fs = require('node:fs');
  const [from, to, gamingTo] = process.argv.slice(2);
  const raw = JSON.parse(fs.readFileSync(from, 'utf8'));
  const at = new Date().toISOString();
  const write = (file, feed, what) => {
    const text = JSON.stringify(feed);
    fs.writeFileSync(file, text);
    console.log(`${feed.presets.length} ${what}, ${text.length} bytes`);
  };
  write(to, shapePresets(raw, at), 'community preset(s)');
  if (gamingTo) {
    write(gamingTo, shapeGamingPresets(raw, at), 'gaming profile(s)');
  }
}
