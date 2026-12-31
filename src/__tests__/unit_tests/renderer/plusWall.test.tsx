/**
 * @jest-environment jsdom
 *
 * The Get Plus page's wall never stands on the same six things (Ivan,
 * 2026-12-22: "make this screen to show different things").
 */

import { fireEvent, render } from '@testing-library/react';
import PlusWall, {
  nextWall,
  openingWall,
} from '../../../renderer/components/featureTour/PlusWall';
import { I18nProvider } from '../../../renderer/utils/I18nContext';

const ids = (wall: { id: string }[]) => wall.map(({ id }) => id);

/** Openings all along the lists, never by chance. */
const OPENINGS = Array.from({ length: 24 }, (_, at) => at / 24);

it('opens on other things each time, and never on one thing twice', () => {
  const opened = OPENINGS.map((at) => ids(openingWall(() => at)));
  opened.forEach((wall) => expect(new Set(wall).size).toBe(6));
  expect(new Set(opened.map((wall) => wall.join())).size).toBeGreaterThan(8);
});

it('gives one place its next at a time, all of them in one round', () => {
  OPENINGS.forEach((at) => {
    const walls = [openingWall(() => at)];
    for (let turn = 0; turn < 60; turn += 1) {
      walls.push(nextWall(walls[turn], turn));
    }
    walls.slice(1).forEach((next, turn) => {
      const before = ids(walls[turn]);
      const changed = ids(next).filter((id, place) => id !== before[place]);
      expect(changed).toHaveLength(1);
      expect(new Set(ids(next)).size).toBe(6);
    });
    // Six turns are one round: every place has had its next.
    const first = ids(walls[0]);
    ids(walls[6]).forEach((id, place) => expect(id).not.toBe(first[place]));
  });
});

it('shows every scene, theme and piece it ships, given time', () => {
  let wall = openingWall(() => 0);
  const seen = new Set(ids(wall));
  for (let turn = 0; turn < 120; turn += 1) {
    wall = nextWall(wall, turn);
    ids(wall).forEach((id) => seen.add(id));
  }
  // Eight scenes, eight themes and ten pieces.
  expect(seen.size).toBe(26);
});

it('lets what was there go once the next has covered it', () => {
  const { container } = render(
    <I18nProvider>
      <PlusWall />
    </I18nProvider>,
  );
  const shown = () => container.querySelectorAll('.tour-getplus__shown');
  expect(shown()).toHaveLength(6);
  const pace = container.querySelector('.tour-getplus__pace');
  fireEvent.animationIteration(pace as Element);
  expect(shown()).toHaveLength(7);
  const arriving = container.querySelector('.is-arriving') as Element;
  // The picture's own drift ending is not the arrival ending.
  fireEvent.animationEnd(arriving.firstElementChild as Element);
  expect(shown()).toHaveLength(7);
  fireEvent.animationEnd(arriving);
  expect(shown()).toHaveLength(6);
});
