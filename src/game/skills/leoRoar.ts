import { pct } from '../traits/format';
import { around } from './areas';
import type { SkillDef } from './types';

// Leo (season 8, 1g Frost Rider / Hunter; a mount, the lion). Per star, index 0 = 1★.
export const LEO_ROAR = {
  atk: [4.65, 4.65, 6.25], // of attack, physical, to its target
  shield: [0.12, 0.12, 0.15], // of its max hp
  shieldSeconds: 4, // shortcut: not given; a typical shield length, until a number is set
  // Ridden: when its rider casts, allies around the rider gain this share of their attack and magic attack.
  roar: 0.35,
  roarSeconds: 5, // shortcut: not given; like Kupa's buff, until a number is set
};

const EFFECT = 'leoroar';

export const leoRoar: SkillDef = {
  id: EFFECT,
  name: 'Lion Roar',
  desc:
    `Deals {atk} of attack as physical damage to its target and gains a shield of {shield} of its max HP for ${LEO_ROAR.shieldSeconds}s. ` +
    `Ridden: each time its rider casts, it roars: allies around the rider gain ${pct(LEO_ROAR.roar)} attack and magic attack for ${LEO_ROAR.roarSeconds}s.`,
  damage: { atk: 'physical' },
  values: () => ({ atk: LEO_ROAR.atk.map(pct), shield: LEO_ROAR.shield.map(pct) }),
  cast(api, caster, target) {
    const i = caster.star - 1;
    const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (victim) api.hit(caster, victim, caster.stats.atk * LEO_ROAR.atk[i], 'physical', EFFECT);
    api.shield(caster, caster.maxHp * LEO_ROAR.shield[i], LEO_ROAR.shieldSeconds, `${EFFECT}Shield`);
  },
  ridden(api, rider) {
    for (const p of around(rider)) {
      const ally = api.occupant(p);
      if (!ally || ally.side !== rider.side || ally.hp <= 0) continue;
      const mods = [
        { stat: 'atk' as const, add: Math.round(ally.stats.atk * LEO_ROAR.roar) },
        { stat: 'ap' as const, add: Math.round(ally.stats.ap * LEO_ROAR.roar) },
      ];
      api.buff(ally, mods, LEO_ROAR.roarSeconds, `${EFFECT}Rally`, rider);
    }
  },
};
