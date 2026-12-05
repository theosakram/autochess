import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Grok (season 8, 1g Titan / Defender). Per star, index 0 = 1★.
export const IRON_KNUCKLE = {
  atk: [3.25, 3.25, 4.4], // of attack, physical, to its target
  shield: [0.1, 0.1, 0.15], // of max hp
  seconds: 4,
  // Passive: when the fight starts, the allies directly left and right of it get this much armor and magic resist.
  sideDef: 6,
};

const EFFECT = 'ironknuckle';

export const ironKnuckle: SkillDef = {
  id: 'ironknuckle',
  name: 'Iron Knuckle',
  desc:
    `Hits its target for {atk} of attack as physical damage, then gains a shield of {shield} of its max HP for ${IRON_KNUCKLE.seconds}s. ` +
    `Passive: when the fight starts, the allies directly left and right of it get +${IRON_KNUCKLE.sideDef} armor and magic resist for the fight.`,
  damage: { atk: 'physical' },
  values: () => ({ atk: IRON_KNUCKLE.atk.map(pct), shield: IRON_KNUCKLE.shield.map(pct) }),
  atStart(api, caster) {
    for (const dx of [-1, 1]) {
      const ally = api.occupant({ x: caster.x + dx, y: caster.y });
      if (ally && ally.side === caster.side) {
        api.buff(ally, [{ stat: 'armor', add: IRON_KNUCKLE.sideDef }, { stat: 'mr', add: IRON_KNUCKLE.sideDef }], Infinity, `${EFFECT}Guard`, caster);
      }
    }
  },
  cast(api, caster, target) {
    const i = caster.star - 1;
    if (target.hp > 0) api.hit(caster, target, caster.stats.atk * IRON_KNUCKLE.atk[i], 'physical', EFFECT);
    api.shield(caster, caster.maxHp * IRON_KNUCKLE.shield[i], IRON_KNUCKLE.seconds, EFFECT);
  },
};
