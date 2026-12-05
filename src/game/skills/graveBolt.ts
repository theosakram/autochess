import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Johnson (3g Necromancer / Dauntless, season 8): a bolt at its target, then a shield of its max hp. Per star, index 0 = 1★.
export const GRAVE_BOLT = {
  ap: [4.05, 4.05, 6.15], // of magic attack, magic
  shield: [0.15, 0.15, 0.2], // of its max hp
  seconds: 4,
};

export const graveBolt: SkillDef = {
  id: 'gravebolt',
  name: 'Grave Bolt',
  desc: `Hurls a bolt at its target for {ap} of magic attack as magic damage, then shields itself for {shield} of its max HP for ${GRAVE_BOLT.seconds}s.`,
  damage: { ap: 'magic' },
  values: () => ({ ap: GRAVE_BOLT.ap.map(pct), shield: GRAVE_BOLT.shield.map(pct) }),
  cast(api, caster, target) {
    const i = caster.star - 1;
    const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (victim) {
      api.showProjectile(caster, victim, 0.3, 'gravebolt');
      api.hit(caster, victim, caster.stats.ap * GRAVE_BOLT.ap[i], 'magic', 'gravebolt');
    }
    api.shield(caster, Math.round(caster.maxHp * GRAVE_BOLT.shield[i]), GRAVE_BOLT.seconds, 'gravebolt');
  },
};
