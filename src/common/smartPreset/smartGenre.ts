/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { GENRE_RACKS, genreChainId } from '../dsp/genres';

/**
 * Which of FluidEQ's genre presets a record's own genre tag means.
 *
 * Smart EQ has no assistant to read "Funk / Soul" and know the style: the
 * tag is all it has, and tags are written every way there is. A tag is
 * folded to plain words and looked for among the spellings each genre is
 * known to be tagged under. A tag nothing here knows names no genre, and
 * Smart EQ then says so and works from the measurement alone: a guess at a
 * style would switch on filters that style's own records are better without.
 *
 * Kept out of `common/dsp`, whose every file is in the DSP receipts'
 * fingerprint.
 */

/** Each genre's id (`GENRE_RACKS`) and the tags that mean it, folded. */
const TAGS: Readonly<Record<string, readonly string[]>> = {
  country: ['country', 'country western'],
  modernCountry: ['modern country', 'contemporary country', 'country pop'],
  americana: ['americana', 'alt country', 'roots', 'roots rock'],
  bluegrass: ['bluegrass'],
  folk: ['folk', 'folk rock', 'traditional folk', 'celtic'],
  acoustic: ['acoustic', 'unplugged'],
  singerSongwriter: ['singer songwriter', 'cantautor'],
  electronic: ['electronic', 'electronica', 'electro', 'idm'],
  edm: ['edm', 'dance', 'electronic dance', 'big room', 'electro house'],
  house: ['house', 'deep house', 'tech house', 'progressive house'],
  techno: ['techno', 'minimal techno'],
  trance: ['trance', 'psytrance', 'goa'],
  drumBass: ['drum and bass', 'drum bass', 'drum n bass', 'dnb', 'jungle'],
  dubstep: ['dubstep', 'brostep', 'bass music'],
  downtempo: ['downtempo', 'trip hop'],
  chillout: ['chillout', 'chill out', 'chill', 'lounge'],
  lofi: ['lofi', 'lo fi', 'lo fi hip hop', 'chillhop'],
  ambient: ['ambient', 'drone'],
  newAge: ['new age'],
  jazz: ['jazz', 'bebop', 'swing', 'big band', 'vocal jazz', 'latin jazz'],
  smoothJazz: ['smooth jazz'],
  fusion: ['fusion', 'jazz fusion', 'jazz rock', 'jazz funk'],
  blues: ['blues', 'blues rock'],
  classical: ['classical', 'baroque', 'chamber music', 'classique', 'klassik'],
  orchestra: [
    'orchestral',
    'orchestra',
    'symphony',
    'symphonic',
    'soundtrack',
    'film score',
    'score',
  ],
  opera: ['opera'],
  piano: ['piano', 'solo piano'],
  strings: ['strings', 'string quartet'],
  latin: ['latin', 'latino', 'musica latina'],
  latinPop: ['latin pop', 'pop latino'],
  reggaeton: ['reggaeton', 'urbano latino', 'latin urban'],
  salsa: ['salsa', 'son', 'timba', 'son cubano'],
  bachata: ['bachata'],
  merengue: ['merengue'],
  cumbia: ['cumbia', 'vallenato'],
  bossaNova: ['bossa nova', 'bossanova', 'mpb'],
  samba: ['samba', 'pagode'],
  flamenco: ['flamenco', 'rumba'],
  regionalMexican: [
    'regional mexican',
    'regional mexicano',
    'banda',
    'norteno',
    'ranchera',
    'mariachi',
  ],
  corridos: ['corridos', 'corrido', 'corridos tumbados'],
  pop: ['pop'],
  dancePop: ['dance pop', 'electropop', 'europop'],
  indiePop: ['indie pop', 'dream pop', 'bedroom pop'],
  synthPop: ['synthpop', 'synth pop', 'synthwave'],
  newWave: ['new wave', 'post punk'],
  kPop: ['k pop', 'kpop', 'korean pop'],
  jPop: ['j pop', 'jpop', 'anime'],
  cPop: ['c pop', 'cpop', 'mandopop', 'cantopop'],
  ballad: ['ballad', 'ballads', 'balada', 'baladas'],
  reggae: ['reggae', 'roots reggae'],
  dub: ['dub'],
  dancehall: ['dancehall'],
  ska: ['ska'],
  rock: ['rock', 'rock and roll', 'rock n roll', 'rock roll'],
  popRock: ['pop rock', 'soft rock'],
  classicRock: ['classic rock'],
  alternativeRock: ['alternative rock', 'alternative', 'alt rock'],
  indieRock: ['indie rock', 'indie'],
  progressiveRock: ['progressive rock', 'prog rock', 'prog', 'art rock'],
  hardRock: ['hard rock', 'glam rock'],
  metal: [
    'metal',
    'heavy metal',
    'thrash metal',
    'death metal',
    'black metal',
    'power metal',
    'metalcore',
    'nu metal',
  ],
  punk: ['punk', 'punk rock', 'hardcore punk', 'hardcore'],
  popPunk: ['pop punk', 'emo'],
  grunge: ['grunge'],
  hiphop: ['hip hop', 'hiphop', 'hip hop rap'],
  rap: ['rap', 'gangsta rap'],
  trap: ['trap'],
  rnb: ['r b', 'rnb', 'r n b', 'rhythm and blues', 'contemporary r b'],
  soul: ['soul', 'motown'],
  neoSoul: ['neo soul'],
  funk: ['funk'],
  disco: ['disco'],
  afrobeat: ['afrobeat'],
  afrobeats: ['afrobeats', 'afropop', 'afro pop'],
  amapiano: ['amapiano'],
  highlife: ['highlife'],
  world: ['world', 'world music', 'international'],
  bollywood: ['bollywood', 'filmi', 'indian pop'],
  bhangra: ['bhangra'],
  indianClassical: ['indian classical', 'hindustani', 'carnatic'],
  arabicPop: ['arabic pop', 'arabic', 'khaleeji'],
  turkishPop: ['turkish pop', 'turkish'],
  gospel: ['gospel'],
  christian: ['christian', 'worship', 'ccm'],
};

/** The genres Smart EQ knows a tag for, by id. Read by its test. */
export const SMART_GENRE_TAGS = TAGS;

const MARKS = /[̀-ͯ]/g;
const NOT_WORDS = /[^a-z0-9]+/g;

/** A tag as plain words: "Hip-Hop/Rap" and "hip hop rap" are one. */
const folded = (tag: string): string =>
  tag
    .normalize('NFKD')
    .replace(MARKS, '')
    .toLowerCase()
    .replace(NOT_WORDS, ' ')
    .trim();

const SPELLINGS: readonly { words: string; id: string }[] = Object.entries(
  TAGS,
).flatMap(([id, tags]) => tags.map((words) => ({ words, id })));

/** The genre a folded tag means: named whole, or else by its leading words. */
const genreOfFolded = (tag: string): string | undefined => {
  const whole = SPELLINGS.find((one) => one.words === tag);
  if (whole) {
    return whole.id;
  }
  // "Funk / Soul", "Alternative Rock, Indie": the style named first, by its
  // longest spelling there, so "pop rock" is Pop rock and never Pop.
  const padded = ` ${tag} `;
  let best: { at: number; length: number; id: string } | undefined;
  SPELLINGS.forEach(({ words, id }) => {
    const at = padded.indexOf(` ${words} `);
    if (
      at >= 0 &&
      (!best || at < best.at || (at === best.at && words.length > best.length))
    ) {
      best = { at, length: words.length, id };
    }
  });
  return best?.id;
};

/**
 * The genre preset a record's tags mean, by its chain's id, or nothing.
 * `tags` come commonest first (`albumTags`): the first that names a genre
 * FluidEQ has is the record's.
 */
export const genreOfTags = (tags: readonly string[]): string | undefined => {
  for (let index = 0; index < tags.length; index += 1) {
    const id = genreOfFolded(folded(tags[index]));
    const rack = id ? GENRE_RACKS.find((one) => one.id === id) : undefined;
    if (rack) {
      return genreChainId(rack);
    }
  }
  return undefined;
};
