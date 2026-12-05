import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Juvia (season 8, 2g Fairy Tail / Stargazer). Per star, index 0 = 1★.
export const WATER_LOCK = {
  ap: [7.15, 7.6, 9.85], // of magic attack, magic, to its target
  // Fairy Tail: its attacks put a water mark (one per enemy). This skill slows a water-marked target's attack speed by
  // this much, by how many Fairy Tail heroes are on the board (1, 2, ... 6+; orbs don't count)...
  slow: [0.2, 0.25, 0.3, 0.35, 0.4, 0.45],
  // ...for this long: `base` seconds plus `perHero` for each of those heroes.
  seconds: { base: 2.5, perHero: 1 },
};

const EFFECT = 'waterlock';

export const waterLock: SkillDef = {
  id: 'waterlock',
  name: 'Water Lock',
  desc:
    'Strikes its target with water for {ap} of magic attack as magic damage. ' +
    `Its Fairy Mark is water: if its target has it, this skill slows its attack speed by ${WATER_LOCK.slow.map(pct).join('/')} ` +
    `for 1/2/3/4/5/6+ Fairy Tail heroes on the board (orbs don't count), for ${WATER_LOCK.seconds.base}s plus ${WATER_LOCK.seconds.perHero}s per hero.`,
  damage: { ap: 'magic' },
  values: () => ({ ap: WATER_LOCK.ap.map(pct) }),
  cast(api, caster, target) {
    const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (!victim) return;
    const heroes = api.heroesOnBoard(caster, 'fairytail');
    const water = api.hasMark(victim, 'water');
    api.showProjectile(caster, victim, 0.25, EFFECT);
    if (api.hit(caster, victim, caster.stats.ap * WATER_LOCK.ap[caster.star - 1], 'magic', EFFECT) || !heroes || !water) return;
    const slow = WATER_LOCK.slow[Math.min(heroes, WATER_LOCK.slow.length) - 1];
    api.buff(victim, [{ stat: 'attackSpeed', add: -slow }], WATER_LOCK.seconds.base + WATER_LOCK.seconds.perHero * heroes, `${EFFECT}Slow`, caster);
  },
};
