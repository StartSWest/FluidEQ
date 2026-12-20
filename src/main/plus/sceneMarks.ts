import { rpc, type IAuthorised } from './galleryApi';

/**
 * The account's own likes and adds: what `gallery_scenes` answered per asker
 * as `liked` and `added`, which the public catalog cannot carry. Asked once
 * per account per session (`my_scene_marks`, fluideq-premium 0136) and then
 * kept here as the account likes and adds — a few hundred bytes, against the
 * gallery query every list used to run.
 *
 * `undefined` from `marks` is "not known": the server could not be reached,
 * or is one from before 0136. The gallery then asks the server as it always
 * did, so nothing on screen is ever a guess.
 */

export interface ISceneMarks {
  liked: ReadonlySet<string>;
  added: ReadonlySet<string>;
}

export const markKey = (authorId: string, sceneId: string) =>
  `${authorId}/${sceneId}`;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SCENE_ID = /^[a-z][a-z0-9-]{1,47}$/;

const readPairs = (value: unknown): Set<string> | undefined => {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const keys = new Set<string>();
  const valid = value.every((pair: unknown) => {
    if (
      !Array.isArray(pair) ||
      typeof pair[0] !== 'string' ||
      typeof pair[1] !== 'string' ||
      !UUID.test(pair[0].toLowerCase()) ||
      !SCENE_ID.test(pair[1])
    ) {
      return false;
    }
    keys.add(markKey(pair[0].toLowerCase(), pair[1]));
    return true;
  });
  return valid ? keys : undefined;
};

export const readSceneMarks = (body: unknown): ISceneMarks | undefined => {
  if (typeof body !== 'object' || body === null) {
    return undefined;
  }
  const record = body as Record<string, unknown>;
  const liked = readPairs(record.liked);
  const added = readPairs(record.added);
  return liked && added ? { liked, added } : undefined;
};

export interface ISceneMarksStore {
  /** This account's marks, asked once; undefined when they cannot be had. */
  marks(auth: IAuthorised, accountId: string): Promise<ISceneMarks | undefined>;
  /** A like or an add this app just made, kept without asking again. */
  note(
    accountId: string,
    kind: 'liked' | 'added',
    authorId: string,
    sceneId: string,
    on: boolean,
  ): void;
}

export const createSceneMarks = (): ISceneMarksStore => {
  let account: string | undefined;
  let held: Promise<{ liked: Set<string>; added: Set<string> } | undefined> =
    Promise.resolve(undefined);
  let asked = false;
  // A server before 0136 has no such question (404); it is not asked again
  // this session, and every list goes to the gallery query as before.
  let unsupported = false;

  const ask = async (auth: IAuthorised) => {
    try {
      const response = await rpc(auth, 'my_scene_marks', {});
      if (response.status === 404) {
        unsupported = true;
      }
      if (!response.ok) {
        return undefined;
      }
      const marks = readSceneMarks(await response.json());
      return marks
        ? { liked: new Set(marks.liked), added: new Set(marks.added) }
        : undefined;
    } catch {
      return undefined;
    }
  };

  return {
    marks: (auth, accountId) => {
      if (account !== accountId) {
        account = accountId;
        asked = false;
      }
      if (!asked) {
        asked = true;
        held = ask(auth).then((marks) => {
          // A failure is not kept: the next list asks again.
          if (!marks && account === accountId && !unsupported) {
            asked = false;
          }
          return marks;
        });
      }
      return held;
    },
    note: (accountId, kind, authorId, sceneId, on) => {
      if (account !== accountId) {
        return;
      }
      held = held.then((marks) => {
        if (marks) {
          const set = marks[kind];
          const key = markKey(authorId, sceneId);
          if (on) {
            set.add(key);
          } else {
            set.delete(key);
          }
        }
        return marks;
      });
    },
  };
};
