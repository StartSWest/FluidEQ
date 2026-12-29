import {
  createListingWords,
  type IWordedListing,
} from '../../../main/plus/listingWords';

const settled = async () => {
  for (let step = 0; step < 20; step += 1) {
    // eslint-disable-next-line no-await-in-loop -- one microtask per step
    await Promise.resolve();
  }
};

/** A list of the server's at some mark, and the copy kept of it here. */
const listOf = <TMark extends number | string>(held?: TMark, server = held) => {
  const at = {
    held,
    server,
    isWanted: true,
    answer: async () => true,
    asked: 0,
  };
  const listing: IWordedListing<TMark> = {
    isWanted: () => at.isWanted,
    held: () => at.held,
    ask: async () => {
      at.asked += 1;
      const isAnswered = await at.answer();
      if (isAnswered) {
        at.held = at.server;
      }
      return isAnswered;
    },
  };
  return { at, listing };
};

const setUp = () => {
  const looks = listOf<number>(1);
  const gallery = listOf<string>('g');
  const words = createListingWords({
    looks: looks.listing,
    gallery: gallery.listing,
  });
  const asked = () => [looks.at.asked, gallery.at.asked];
  return {
    looks: looks.at,
    gallery: gallery.at,
    words,
    asked,
  };
};

describe('a word on the line', () => {
  it('asks nothing while nothing changed, and only for the list that did', async () => {
    const { looks, words, asked } = setUp();
    words.heard({ looks: 1, gallery: 'g' });
    await settled();
    expect(asked()).toEqual([0, 0]);

    looks.server = 2;
    words.heard({ looks: 2, gallery: 'g' });
    await settled();
    expect(asked()).toEqual([1, 0]);
    expect(looks.held).toBe(2);
    words.heard({ looks: 2 });
    await settled();
    expect(asked()).toEqual([1, 0]);
  });

  it('goes back with the server, and says nothing of a list it leaves out', async () => {
    const { looks, words, asked } = setUp();
    looks.held = 9;
    looks.server = 4;
    words.heard({ looks: 4 });
    await settled();
    expect(asked()).toEqual([1, 0]);
    expect(looks.held).toBe(4);
  });

  it('does not ask twice for one word though the answer stood further on', async () => {
    const { looks, words, asked } = setUp();
    looks.server = 3;
    words.heard({ looks: 2 });
    await settled();
    expect(looks.held).toBe(3);
    words.heard({ looks: 2 });
    await settled();
    expect(asked()[0]).toBe(1);
  });

  it('asks once more for all that came meanwhile, about the last of it', async () => {
    const { looks, words, asked } = setUp();
    const releases: (() => void)[] = [];
    looks.answer = () =>
      new Promise<boolean>((resolve) => {
        releases.push(() => resolve(true));
      });
    looks.server = 2;
    words.heard({ looks: 2 });
    await settled();
    [3, 4, 5].forEach((rev) => words.heard({ looks: rev }));
    await settled();
    expect(asked()[0]).toBe(1);
    // The first answer was read before the three that came after it.
    releases[0]();
    await settled();
    expect(looks.held).toBe(2);
    looks.server = 5;
    releases[1]();
    await settled();
    expect(asked()[0]).toBe(2);
    expect(looks.held).toBe(5);
  });

  it('leaves a failed question for the next word, and asks it then', async () => {
    const { looks, words, asked } = setUp();
    looks.server = 2;
    looks.answer = () => Promise.reject(new Error('503'));
    words.heard({ looks: 2 });
    await settled();
    looks.answer = async () => false;
    words.heard({ looks: 2 });
    await settled();
    expect(asked()[0]).toBe(2);
    expect(looks.held).toBe(1);
    looks.answer = async () => true;
    words.heard({ looks: 2 });
    await settled();
    expect(asked()[0]).toBe(3);
    expect(looks.held).toBe(2);
  });

  it('asks for another account what was answered for the first', async () => {
    const { looks, words, asked } = setUp();
    looks.server = 2;
    words.heard({ looks: 2 });
    await settled();
    looks.held = undefined;
    words.heard({ looks: 2 });
    await settled();
    expect(asked()[0]).toBe(1);
    words.forget();
    words.heard({ looks: 2 });
    await settled();
    expect(asked()[0]).toBe(2);
  });

  it('asks nothing for a list of no use now', async () => {
    const { gallery, words, asked } = setUp();
    gallery.isWanted = false;
    words.heard({ gallery: 'h' });
    await settled();
    expect(asked()).toEqual([0, 0]);
  });
});
