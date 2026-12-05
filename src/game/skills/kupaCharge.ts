import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Kupa (season 8, 3g Frost Rider / Fighter; a mount). Per star, index 0 = 1★.
export const KUPA_CHARGE = {
  atk: [5.25, 5.35, 8.7], // of attack, physical, to its target
  attackSpeed: 0.5,
  seconds: 5,
};

export const kupaCharge: SkillDef = {
  id: 'kupacharge',
  name: 'Frost Charge',
  desc:
    `Deals {atk} of attack as physical damage to its target and gains ${pct(KUPA_CHARGE.attackSpeed)} attack speed for ${KUPA_CHARGE.seconds}s. ` +
    `Ridden: each time its rider casts, the rider gains ${pct(KUPA_CHARGE.attackSpeed)} attack speed for ${KUPA_CHARGE.seconds}s.`,
  damage: { atk: 'physical' },
  values: () => ({ atk: KUPA_CHARGE.atk.map(pct) }),
  cast(api, caster, target) {
    const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (victim) api.hit(caster, victim, caster.stats.atk * KUPA_CHARGE.atk[caster.star - 1], 'physical', 'kupacharge');
    api.buff(caster, [{ stat: 'attackSpeed', add: KUPA_CHARGE.attackSpeed }], KUPA_CHARGE.seconds, 'kupacharge', caster);
  },
  ridden(api, rider) {
    api.buff(rider, [{ stat: 'attackSpeed', add: KUPA_CHARGE.attackSpeed }], KUPA_CHARGE.seconds, 'kupacharge', rider);
  },
};
