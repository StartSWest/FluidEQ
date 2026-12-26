/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The page's waits (`waitByAnimation`) on a clock the test moves: jsdom has
 * no animations, and a wait is one spent in its delay.
 */
export interface IFakeWaits {
  /** How many are waiting. */
  readonly size: number;
  /** Moves the clock to `time` and ends, once each, the waits over by then. */
  endBy(time: number): void;
  restore(): void;
}

const installFakeWaits = (): IFakeWaits => {
  const ends = new Map<FakeAnimation, number>();
  let now = 0;
  /** Called with `new`, which an object handed back takes the place of. */
  function FakeEffect(
    _target: null,
    _frames: null,
    { delay }: { delay: number },
  ) {
    return { delay };
  }
  class FakeAnimation {
    onfinish: (() => void) | null = null;

    private readonly delay: number;

    constructor({ delay }: { delay: number }) {
      this.delay = delay;
    }

    play() {
      ends.set(this, now + this.delay);
    }

    cancel() {
      ends.delete(this);
    }
  }
  const before = {
    Animation: Object.getOwnPropertyDescriptor(window, 'Animation'),
    KeyframeEffect: Object.getOwnPropertyDescriptor(window, 'KeyframeEffect'),
  };
  Object.entries({
    Animation: FakeAnimation,
    KeyframeEffect: FakeEffect,
  }).forEach(([name, value]) =>
    Object.defineProperty(window, name, { configurable: true, value }),
  );
  return {
    get size() {
      return ends.size;
    },
    endBy: (time) => {
      now = time;
      [...ends]
        .filter(([, end]) => end <= time)
        .forEach(([wait]) => {
          // Not one that an earlier of them let go.
          if (ends.delete(wait)) {
            wait.onfinish?.();
          }
        });
    },
    restore: () =>
      Object.entries(before).forEach(([name, descriptor]) => {
        if (descriptor) {
          Object.defineProperty(window, name, descriptor);
        } else {
          Reflect.deleteProperty(window, name);
        }
      }),
  };
};

export default installFakeWaits;
