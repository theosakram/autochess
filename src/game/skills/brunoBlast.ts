import { pct } from '../traits/format';
import { empoweredAttack } from './empoweredAttack';

// Bruno (season 8, 3g Titan / Deadeye). Per star, index 0 = 1★. Its next attack deals `total` of its attack
// (before traits, items and other bonuses, which apply on top as usual).
export const BRUNO_BLAST = {
  total: [5.3, 5.3, 10],
};

export const brunoBlast = {
  ...empoweredAttack({ id: 'brunoblast', name: 'Overcharged Shot', bonus: BRUNO_BLAST.total.map((t) => t - 1) }),
  desc: 'Empowers its next attack to deal {total} of its attack.',
  damage: { total: 'attack' as const },
  values: () => ({ total: BRUNO_BLAST.total.map(pct) }),
};
