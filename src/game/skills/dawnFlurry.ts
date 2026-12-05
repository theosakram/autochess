import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Zhu Yong (season 8, 4g Dawnbreaker / Fighter). Per star, index 0 = 1★.
export const DAWN_FLURRY = {
  first: [2.4, 3, 10.5], // x a basic attack, for each of the first two
  last: [3.2, 4.2, 13], // x a basic attack, the third
  gap: 0.2, // seconds between the three
};

export const dawnFlurry: SkillDef = {
  id: 'dawnflurry',
  name: 'Dawn Flurry',
  desc:
    `Attacks 3 times in quick succession (${DAWN_FLURRY.gap}s apart): the first two deal {first} of attack, the last {last}, ` +
    "as physical damage. They're full attacks: crits, Fighter's extra hit and on-hit effects all work.",
  damage: { first: 'physical', last: 'physical' },
  values: () => ({ first: DAWN_FLURRY.first.map(pct), last: DAWN_FLURRY.last.map(pct) }),
  cast(api, caster, target) {
    const i = caster.star - 1;
    let n = 0;
    const strike = () => {
      const mult = n++ < 2 ? DAWN_FLURRY.first[i] : DAWN_FLURRY.last[i];
      // If the first target has fallen, the rest go to the nearest enemy.
      const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
      if (victim) api.attack(caster, victim, mult, false);
    };
    strike();
    api.repeat(caster, DAWN_FLURRY.gap, 2, strike);
  },
};
