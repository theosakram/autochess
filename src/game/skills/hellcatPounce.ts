import { dist } from '../grid';
import { pct } from '../traits/format';
import { freeCellNextTo } from './dashStrike';
import type { SkillDef } from './types';

// Hellcat (season 8, 2g Titan / Scavenger). Per star, index 0 = 1★.
export const HELLCAT_POUNCE = {
  hits: 5,
  atk: [0.85, 0.85, 1.35], // of attack per hit, physical
  speed: 0.5, // attack speed, after
  seconds: 4,
};

const EFFECT = 'hellcatpounce';

export const hellcatPounce: SkillDef = {
  id: 'hellcatpounce',
  name: 'Hellcat Pounce',
  desc:
    `Blinks to the enemy with the lowest HP and claws it ${HELLCAT_POUNCE.hits} times for {atk} of attack each as physical damage, ` +
    `then gains +${pct(HELLCAT_POUNCE.speed)} attack speed for ${HELLCAT_POUNCE.seconds}s.`,
  damage: { atk: 'physical' },
  values: () => ({ atk: HELLCAT_POUNCE.atk.map(pct) }),
  cast(api, caster) {
    const victim = api.enemiesOf(caster).sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
    if (victim) {
      if (dist(caster, victim) > 1) {
        const landing = freeCellNextTo(api, victim, caster);
        if (landing) api.dashTo(caster, landing, undefined, EFFECT);
      }
      const raw = caster.stats.atk * HELLCAT_POUNCE.atk[caster.star - 1];
      for (let n = 0; n < HELLCAT_POUNCE.hits && victim.hp > 0; n++) api.hit(caster, victim, raw, 'physical', EFFECT);
    }
    api.buff(caster, [{ stat: 'attackSpeed', add: HELLCAT_POUNCE.speed }], HELLCAT_POUNCE.seconds, EFFECT, caster);
  },
};
