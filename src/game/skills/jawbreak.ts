import { MAX_COMBAT_TICKS, TICKS_PER_SECOND } from '../config';
import { empoweredAttack } from './empoweredAttack';
import type { SkillDef } from './types';

// Jawbreaker (season 8, 1g Spectre / Fighter). Per star, index 0 = 1★.
export const JAWBREAK = {
  bonus: [3.8, 3.8, 4.85], // more than a normal attack, on its empowered one
  stun: [0.6, 0.6, 0.6],
  // Passive: when the fight starts, it and the allies directly left and right of it get a shield this big for the fight.
  shield: [300, 500, 850],
};

const FOREVER = MAX_COMBAT_TICKS / TICKS_PER_SECOND; // the rest of the fight
const strike = empoweredAttack({ id: 'jawbreak', name: 'Jawbreak', bonus: JAWBREAK.bonus, stun: JAWBREAK.stun });

export const jawbreak: SkillDef = {
  ...strike,
  desc: `${strike.desc} Passive: when the fight starts, it and the allies directly left and right of it gain a {guard} shield for the fight.`,
  values: () => ({ ...strike.values(), guard: JAWBREAK.shield.map(String) }),
  atStart(api, caster) {
    const amount = JAWBREAK.shield[caster.star - 1];
    for (const dx of [0, -1, 1]) {
      const ally = dx ? api.occupant({ x: caster.x + dx, y: caster.y }) : caster;
      if (ally && ally.side === caster.side) api.shield(ally, amount, FOREVER, 'jawbreakGuard');
    }
  },
};
