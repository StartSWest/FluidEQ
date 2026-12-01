/**
 * @jest-environment node
 */

/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A picture Higgsfield finished, brought into the chat by main (Ivan,
 * 2026-11-29, through FluidWallpapers: "fix the FluidEQ too"): the window
 * loads nothing from outside (its CSP), and the address came in a tool's
 * answer, so main fetches it only as a picture from a public https address,
 * no bigger than a picture can be, never followed anywhere else, and only
 * for as long as the chat lets it run. Each refusal stands beside the
 * accepted case it differs from by one thing, so "refused" can never mean
 * "refuses everything".
 */

import {
  fetchMadePicture,
  madePictureAddress,
  MAX_MADE_PICTURE_BYTES,
} from '../../../main/studioChat/higgsfieldPicture';

/** A 2x1 PNG's first bytes: signature, IHDR, width 2, height 1. */
const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44,
  0x52, 0, 0, 0, 2, 0, 0, 0, 1, 8, 6, 0, 0, 0, 0, 0, 0, 0,
]);

/** A 2x1 baseline JPEG's first bytes: SOI, then SOF0 with height 1, width 2. */
const JPEG = new Uint8Array([
  0xff, 0xd8, 0xff, 0xc0, 0, 17, 8, 0, 1, 0, 2, 3, 1, 0x22, 0, 2, 0x11, 1, 3,
  0x11, 1, 0xff, 0xd9,
]);

const ADDRESS = 'https://d1fixture.cloudfront.net/user_fixture/hf_1.png';

const answer = (
  body: Uint8Array<ArrayBuffer> | null,
  init: { status?: number; headers?: Record<string, string> } = {},
) =>
  new Response(body, {
    status: init.status ?? 200,
    headers: init.headers ?? { 'content-type': 'image/png' },
  });

const redirect = (location: string, status = 302) =>
  answer(null, { status, headers: { location } });

/** The chat letting the fetch run, as `chatPicturesFlow.ts` hands it. */
const running = () => new AbortController().signal;

const fetching = (
  ...answers: Response[]
): jest.Mock<Promise<Response>, [string, RequestInit]> => {
  const fetch = jest.fn<Promise<Response>, [string, RequestInit]>();
  answers.forEach((one) => fetch.mockResolvedValueOnce(one));
  return fetch;
};

describe('which addresses main fetches', () => {
  it.each([
    ['plain http', 'http://d1fixture.cloudfront.net/a.png'],
    ['a file', 'file:///C:/Windows/win.ini'],
    ['a data address', 'data:image/png;base64,AA=='],
    ['a user and password', 'https://user:pass@cdn.example.com/a.png'],
    ['this computer by name', 'https://localhost/a.png'],
    ['a name under localhost', 'https://app.localhost/a.png'],
    ['one word on the network', 'https://intranet/a.png'],
    ['a loopback number', 'https://127.0.0.1/a.png'],
    ['a private number', 'https://192.168.1.10/a.png'],
    ['a public number', 'https://93.184.216.34/a.png'],
    ['an IPv6 number', 'https://[::1]/a.png'],
    ['a .local name', 'https://printer.local/a.png'],
    ['an .internal name', 'https://cdn.corp.internal/a.png'],
    ['a .lan name', 'https://nas.lan/a.png'],
    ['a .home.arpa name', 'https://router.home.arpa/a.png'],
    ['no address at all', 'not an address'],
  ])('refuses %s, beside a public https address it takes', (_, address) => {
    expect(madePictureAddress(ADDRESS)?.href).toBe(ADDRESS);
    expect(madePictureAddress(address)).toBeUndefined();
  });
});

describe('fetching a made picture', () => {
  it('brings back a PNG, asked without following redirects, sending no cookies', async () => {
    const fetch = fetching(answer(PNG));
    const signal = running();
    await expect(fetchMadePicture(ADDRESS, { fetch, signal })).resolves.toEqual(
      PNG,
    );
    expect(fetch).toHaveBeenCalledWith(
      ADDRESS,
      expect.objectContaining({
        redirect: 'manual',
        credentials: 'omit',
        signal,
      }),
    );
  });

  it('brings back a JPEG labelled as one, and refuses the same bytes labelled PNG', async () => {
    const asJpeg = answer(JPEG, { headers: { 'content-type': 'image/jpeg' } });
    await expect(
      fetchMadePicture(ADDRESS, { fetch: fetching(asJpeg), signal: running() }),
    ).resolves.toEqual(JPEG);
    await expect(
      fetchMadePicture(ADDRESS, {
        fetch: fetching(answer(JPEG)),
        signal: running(),
      }),
    ).resolves.toBeUndefined();
  });

  it('takes a type with parameters, and refuses one that is not a picture type', async () => {
    const withCharset = answer(PNG, {
      headers: { 'content-type': 'Image/PNG; charset=binary' },
    });
    await expect(
      fetchMadePicture(ADDRESS, {
        fetch: fetching(withCharset),
        signal: running(),
      }),
    ).resolves.toEqual(PNG);
    const html = answer(PNG, { headers: { 'content-type': 'text/html' } });
    const gif = answer(PNG, { headers: { 'content-type': 'image/gif' } });
    const none = answer(PNG, { headers: {} });
    await Promise.all(
      [html, gif, none].map((one) =>
        expect(
          fetchMadePicture(ADDRESS, {
            fetch: fetching(one),
            signal: running(),
          }),
        ).resolves.toBeUndefined(),
      ),
    );
  });

  it('refuses bytes that are not the picture the answer claims', async () => {
    const html = new TextEncoder().encode('<html><body>hello</body></html>');
    await expect(
      fetchMadePicture(ADDRESS, {
        fetch: fetching(answer(html)),
        signal: running(),
      }),
    ).resolves.toBeUndefined();
    await expect(
      fetchMadePicture(ADDRESS, {
        fetch: fetching(answer(PNG)),
        signal: running(),
      }),
    ).resolves.toEqual(PNG);
  });

  it('refuses an answer that is not a success', async () => {
    await expect(
      fetchMadePicture(ADDRESS, {
        fetch: fetching(answer(PNG, { status: 403 })),
        signal: running(),
      }),
    ).resolves.toBeUndefined();
    await expect(
      fetchMadePicture(ADDRESS, {
        fetch: fetching(answer(PNG, { status: 200 })),
        signal: running(),
      }),
    ).resolves.toEqual(PNG);
  });

  it('follows a redirect to another public https address', async () => {
    const onward = 'https://cdn2.example.com/hf_1.png';
    const fetch = fetching(redirect(onward), answer(PNG));
    await expect(
      fetchMadePicture(ADDRESS, { fetch, signal: running() }),
    ).resolves.toEqual(PNG);
    expect(fetch).toHaveBeenLastCalledWith(onward, expect.anything());
  });

  it.each([
    ['down to http', 'http://cdn2.example.com/hf_1.png'],
    ['inward by number', 'https://10.0.0.5/hf_1.png'],
    ['inward by name', 'https://localhost/hf_1.png'],
    ['with a password', 'https://a:b@cdn2.example.com/hf_1.png'],
  ])('never follows a redirect %s', async (_, location) => {
    const fetch = fetching(redirect(location, 301), answer(PNG));
    await expect(
      fetchMadePicture(ADDRESS, { fetch, signal: running() }),
    ).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('follows three redirects, and no fourth', async () => {
    const hop = (n: number) => `https://cdn${n}.example.com/hf_1.png`;
    const three = fetching(
      redirect(hop(1)),
      redirect(hop(2)),
      redirect(hop(3)),
      answer(PNG),
    );
    await expect(
      fetchMadePicture(ADDRESS, { fetch: three, signal: running() }),
    ).resolves.toEqual(PNG);
    const four = fetching(
      redirect(hop(1)),
      redirect(hop(2)),
      redirect(hop(3)),
      redirect(hop(4)),
      answer(PNG),
    );
    await expect(
      fetchMadePicture(ADDRESS, { fetch: four, signal: running() }),
    ).resolves.toBeUndefined();
    expect(four).toHaveBeenCalledTimes(4);
  });

  it('refuses a picture larger than the cap, whether it says so or not, and takes one at the cap', async () => {
    const said = answer(PNG, {
      headers: {
        'content-type': 'image/png',
        'content-length': String(MAX_MADE_PICTURE_BYTES + 1),
      },
    });
    await expect(
      fetchMadePicture(ADDRESS, { fetch: fetching(said), signal: running() }),
    ).resolves.toBeUndefined();
    const big = new Uint8Array(MAX_MADE_PICTURE_BYTES + 1);
    big.set(PNG);
    await expect(
      fetchMadePicture(ADDRESS, {
        fetch: fetching(answer(big)),
        signal: running(),
      }),
    ).resolves.toBeUndefined();
    const atCap = big.subarray(0, MAX_MADE_PICTURE_BYTES);
    await expect(
      fetchMadePicture(ADDRESS, {
        fetch: fetching(answer(atCap)),
        signal: running(),
      }),
    ).resolves.toHaveLength(MAX_MADE_PICTURE_BYTES);
  });

  it('ends when the chat lets it go, as no picture, and runs while it does not', async () => {
    const controller = new AbortController();
    let asked: (() => void) | undefined;
    const fetch = jest.fn(
      (_: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(new DOMException('let go', 'AbortError')),
          );
          asked?.();
        }),
    );
    const askedOnce = new Promise<void>((resolve) => {
      asked = resolve;
    });
    const result = fetchMadePicture(ADDRESS, {
      fetch,
      signal: controller.signal,
    });
    await askedOnce;
    controller.abort();
    await expect(result).resolves.toBeUndefined();

    await expect(
      fetchMadePicture(ADDRESS, {
        fetch: fetching(answer(PNG)),
        signal: running(),
      }),
    ).resolves.toEqual(PNG);
  });

  it('a fetch that fails is no picture, never a throw', async () => {
    await expect(
      fetchMadePicture(ADDRESS, {
        fetch: () => Promise.reject(new Error('offline')),
        signal: running(),
      }),
    ).resolves.toBeUndefined();
  });
});
