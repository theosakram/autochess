import { pct } from '../traits/format';
import { around, enemiesOn } from './areas';
import type { SkillDef } from './types';

// Season 8's Eudora (4g Dawnbreaker / Stargazer). Per star, index 0 = 1★.
export const LIGHTNING_MARK = {
  ap: [2.45, 2.95, 8], // of magic attack, magic, to each enemy in the 3x3 around its target
  bonus: [1.3, 1.6, 4], // more, to each enemy there already carrying her lightning mark
  // Each cast marks its target, for the rest of the fight.
};

const EFFECT = 'lightningmark';

export const lightningMark: SkillDef = {
  id: 'lightningmark',
  name: 'Lightning Mark',
  desc:
    'Blasts the 3x3 around its target: each enemy there takes {ap} of magic attack as magic damage, and {bonus} more if it carries ' +
    'her lightning mark. Then marks the target with lightning for the rest of the fight.',
  damage: { ap: 'magic', bonus: 'magic' },
  values: () => ({ ap: LIGHTNING_MARK.ap.map(pct), bonus: LIGHTNING_MARK.bonus.map(pct) }),
  cast(api, caster, target) {
    const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (!victim) return;
    const i = caster.star - 1;
    const zone = [{ x: victim.x, y: victim.y }, ...around(victim)];
    api.showGround(zone, 0.3, EFFECT);
    for (const e of enemiesOn(api, caster, zone)) {
      const marked = caster.skill[`mark${e.id}`];
      api.hit(caster, e, caster.stats.ap * (LIGHTNING_MARK.ap[i] + (marked ? LIGHTNING_MARK.bonus[i] : 0)), 'magic', EFFECT);
    }
    if (victim.hp > 0) caster.skill[`mark${victim.id}`] = 1;
  },
};
