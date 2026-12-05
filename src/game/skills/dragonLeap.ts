import { pct } from '../traits/format';
import { around, enemiesOn } from './areas';
import { crowdedCell } from './mechaWhirl';
import type { SkillDef } from './types';

// Lung (season 8, 4g Dragonslayer / Hunter). Per star, index 0 = 1★.
export const DRAGON_LEAP = {
  atk: [4.9, 4.9, 11.8], // of attack, physical, to each enemy around where it lands
  untargetable: [1, 1.25, 1.5], // seconds it can't be targeted or hurt (it still attacks)
};

const EFFECT = 'dragonleap';

export const dragonLeap: SkillDef = {
  id: 'dragonleap',
  name: 'Dragon Leap',
  desc:
    'Leaps to the spot with the most enemies around it: each enemy next to it takes {atk} of attack as physical damage. ' +
    "Then for {seconds}s it can't be targeted or hurt, but keeps attacking.",
  damage: { atk: 'physical' },
  values: () => ({ atk: DRAGON_LEAP.atk.map(pct), seconds: DRAGON_LEAP.untargetable.map(String) }),
  cast(api, caster) {
    const i = caster.star - 1;
    const to = crowdedCell(api, caster);
    if (to) api.dashTo(caster, to, undefined, EFFECT);
    for (const e of enemiesOn(api, caster, around(caster))) if (e.hp > 0) api.hit(caster, e, caster.stats.atk * DRAGON_LEAP.atk[i], 'physical', EFFECT);
    api.untargetable(caster, DRAGON_LEAP.untargetable[i]);
  },
};
