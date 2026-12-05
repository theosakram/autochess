import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Si Yun Yin (1g Dragon Altar / Hunter). Per star, index 0 = 1★.
export const RENDING_BITE = {
  power: [3.75, 3.75, 5.3], // of attack: the whole enhanced attack
  defense: [12, 14, 20], // armor and magic resist torn off the target
  seconds: 10,
};
// Season 8's Si Yun Yin (2g Spectre / Hunter): the same bite, own damage.
export const RENDING_BITE_8 = { ...RENDING_BITE, power: [2.8, 2.8, 3.8] };

const bite = (id: string, n: typeof RENDING_BITE): SkillDef => ({
  id,
  name: 'Rending Bite',
  desc:
    'Enhances its next attack to deal {power} of attack, then tears the target\'s defenses: ' +
    `-{defense} armor and magic resist for ${n.seconds}s.`,
  damage: { power: 'attack' },
  values: () => ({ power: n.power.map(pct), defense: n.defense.map(String) }),
  cast(api, caster, target) {
    const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (!victim) return;
    const i = caster.star - 1;
    const power = api.attackPower(caster);
    api.basicHit(caster, victim, power.amount * n.power[i], power.type, id);
    if (victim.hp <= 0) return;
    const d = n.defense[i];
    api.debuff(victim, { armor: d, mr: d }, n.seconds, id);
  },
});

export const rendingBite = bite('rendingbite', RENDING_BITE);
export const rendingBite8 = bite('rendingbite8', RENDING_BITE_8);
