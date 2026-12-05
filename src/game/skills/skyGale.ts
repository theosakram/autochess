import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Wendy (season 8, 1g Fairy Tail / Deadeye). Per star, index 0 = 1★.
export const SKY_GALE = {
  atk: [3.65, 3.65, 5.8], // of attack, physical, to its target
  stun: [0.5, 0.72, 1], // seconds
  // Fairy Tail: its attacks put a wind mark (one per enemy). This skill drains a wind-marked target's mana by this
  // much, by how many Fairy Tail heroes are on the board (1, 2, ... 6+; orbs don't count).
  drain: [5, 15, 25, 35, 45, 50],
};

const EFFECT = 'skygale';

export const skyGale: SkillDef = {
  id: 'skygale',
  name: 'Sky Gale',
  desc:
    'Blasts its target with wind for {atk} of attack as physical damage, stunning it for {stun}. ' +
    `Its Fairy Mark is wind: if its target has it, this skill drains ${SKY_GALE.drain.join('/')} mana for 1/2/3/4/5/6+ Fairy Tail heroes on the board (orbs don't count).`,
  damage: { atk: 'physical' },
  values: () => ({ atk: SKY_GALE.atk.map(pct), stun: SKY_GALE.stun.map((s) => `${s}s`) }),
  cast(api, caster, target) {
    const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (!victim) return;
    const i = caster.star - 1;
    api.showProjectile(caster, victim, 0.25, EFFECT);
    const heroes = api.heroesOnBoard(caster, 'fairytail');
    const wind = api.hasMark(victim, 'wind');
    if (api.hit(caster, victim, caster.stats.atk * SKY_GALE.atk[i], 'physical', EFFECT)) return;
    api.stun(victim, SKY_GALE.stun[i], caster);
    if (heroes && wind) api.drainMana(victim, SKY_GALE.drain[Math.min(heroes, SKY_GALE.drain.length) - 1]);
  },
};
