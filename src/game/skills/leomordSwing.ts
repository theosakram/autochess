import { pct } from '../traits/format';
import { around } from './areas';
import type { SkillApi, SkillDef, SkillFighter } from './types';

// Leomord (season 8, 4g Frost Rider / Weapon Master; a rider). Per star, index 0 = 1★.
export const LEOMORD_SWING = {
  bonus: [2.75, 2.75, 7.1], // of attack, on top of a normal hit, to each enemy around it
  shield: [0.1, 0.1, 0.15], // of its max hp
  shieldSeconds: 4, // shortcut: not given; like Leo's shield, until a number is set
};

const EFFECT = 'leomordswing';
const enemiesAround = (api: SkillApi, f: SkillFighter) =>
  around(f).map((p) => api.occupant(p)).filter((e): e is SkillFighter => !!e && e.side !== f.side && e.hp > 0);

export const leomordSwing: SkillDef = {
  id: EFFECT,
  name: 'Frostbound Sweep',
  desc:
    'Passive: while riding, its basic attacks also hit every other enemy on the tiles around it. ' +
    `Active: swings at every enemy around it, dealing {bonus} more damage than a basic attack, and gains a shield of {shield} of its max HP for ${LEOMORD_SWING.shieldSeconds}s.`,
  damage: { bonus: 'attack' },
  values: () => ({ bonus: LEOMORD_SWING.bonus.map(pct), shield: LEOMORD_SWING.shield.map(pct) }),
  onBasicHit(api, caster, target) {
    if (!caster.mount) return;
    const power = api.attackPower(caster);
    for (const e of enemiesAround(api, caster)) if (e !== target) api.basicHit(caster, e, power.amount, power.type, `${EFFECT}Splash`);
  },
  cast(api, caster) {
    const i = caster.star - 1;
    const power = api.attackPower(caster);
    for (const e of enemiesAround(api, caster)) api.basicHit(caster, e, power.amount * (1 + LEOMORD_SWING.bonus[i]), power.type, EFFECT);
    api.shield(caster, caster.maxHp * LEOMORD_SWING.shield[i], LEOMORD_SWING.shieldSeconds, `${EFFECT}Shield`);
  },
};
