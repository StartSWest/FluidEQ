/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Community presets as a file of their own: `presets.json` on the
 * `discussions-data` branch, beside the Forum's `discussions.json`.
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

/** The board a community preset is posted on (the app's `PRESETS_BOARD`). */
const PRESETS_BOARD = 'presets';

/**
 * A preset code as the app writes it (`presetShareCode.ts`): FQP, a format
 * number, a dot, base64url. The fenced block the app's posts put it in comes
 * first; a code pasted bare anywhere in the post is taken when there is none.
 */
const FENCED = /```fluideq-preset\s+(FQP\d{1,3}\.[A-Za-z0-9_-]{8,4000})\s*```/;
const BARE = /(?:^|[^A-Za-z0-9_.-])(FQP\d{1,3}\.[A-Za-z0-9_-]{8,4000})(?![A-Za-z0-9_-])/;

/** The newest comments each entry carries: what the notes show at first. */
const LATEST = 3;
/** A comment's words, cut where the notes' few lines would cut them anyway. */
const TEXT_MAX = 280;
/** A title past this is somebody's paragraph, not a name. */
const TITLE_MAX = 120;

const isGiscus = (login) => login === 'giscus' || login === 'giscus[bot]';

const codeIn = (text) => {
  if (typeof text !== 'string') {
    return null;
  }
  const fenced = FENCED.exec(text);
  if (fenced) {
    return fenced[1];
  }
  const bare = BARE.exec(text);
  return bare ? bare[1] : null;
};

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
const presetOf = (node) => {
  if (node?.category?.slug !== PRESETS_BOARD || node.closed === true) {
    return null;
  }
  const comments = node.comments?.nodes ?? [];
  const promoted = isGiscus(node.author?.login ?? '') && comments.length > 0;
  const opening = promoted ? comments[0] : null;
  const code = opening
    ? codeIn(opening.bodyText)
    : (codeIn(node.body) ?? codeIn(node.bodyText));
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

/** `raw.json` (`{ discussions }`) as `presets.json`, newest post first. */
const shapePresets = (raw, generatedAt) => ({
  generatedAt,
  presets: (raw?.discussions ?? [])
    .map(presetOf)
    .filter((preset) => preset !== null)
    .sort((a, b) => String(b.at).localeCompare(String(a.at))),
});

module.exports = { shapePresets, codeIn };

// Run by the workflow: `node presets-feed.cjs raw.json out/presets.json`.
if (require.main === module) {
  const fs = require('node:fs');
  const [from, to] = process.argv.slice(2);
  const raw = JSON.parse(fs.readFileSync(from, 'utf8'));
  const feed = shapePresets(raw, new Date().toISOString());
  const text = JSON.stringify(feed);
  fs.writeFileSync(to, text);
  console.log(`${feed.presets.length} community preset(s), ${text.length} bytes`);
}
