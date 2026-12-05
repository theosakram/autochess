import { MAX_COMBAT_TICKS, TICKS_PER_SECOND } from '../config';
import { pct } from '../traits/format';
import { beyond } from './areas';
import type { SkillDef } from './types';

// Erza (season 8, 3g Fairy Tail / Weapon Master). Per star, index 0 = 1★.
export const REQUIP = {
  // Until it dies (recasting refreshes, never stacks):
  atk: [0.15, 0.2, 0.5], // of its attack when it first cast, added
  speed: [0.3, 0.3, 0.5], // attack speed
  shield: [375, 1050, 2400], // flat
  splash: [0.35, 0.35, 0.5], // its basic attacks also hit the enemy right behind the target for this share of its attack, physical
  // Fairy Tail: its attacks put a blade mark (one per enemy); its basic attacks on a blade-marked enemy lower its
  // armor and magic resist by this much for the fight, by how many Fairy Tail heroes are on the board (1, ... 6+; orbs don't count).
  shred: [10, 20, 30, 40, 50, 60],
};

const EFFECT = 'requip';
const FOREVER = MAX_COMBAT_TICKS / TICKS_PER_SECOND; // the rest of the fight

export const requip: SkillDef = {
  id: 'requip',
  name: 'Requip',
  desc:
    'Changes armor for the rest of its life: +{atk} attack, +{speed} attack speed and a {shield} shield, and its basic attacks ' +
    'also hit the enemy right behind the target for {splash} of its attack as physical damage. Recasting refreshes it (no stacking). ' +
    `Its Fairy Mark is blade: its attacks on a blade-marked enemy lower its armor and magic resist by ${REQUIP.shred.join('/')} ` +
    "for the fight, for 1/2/3/4/5/6+ Fairy Tail heroes on the board (orbs don't count).",
  damage: { splash: 'physical' },
  values: () => ({ atk: REQUIP.atk.map(pct), speed: REQUIP.speed.map(pct), shield: REQUIP.shield.map(String), splash: REQUIP.splash.map(pct) }),
  cast(api, caster) {
    const i = caster.star - 1;
    caster.skill.baseAtk ??= caster.stats.atk; // so a recast's bonus isn't figured on top of the last one
    api.buff(caster, [{ stat: 'atk', add: Math.round(caster.skill.baseAtk * REQUIP.atk[i]) }, { stat: 'attackSpeed', add: REQUIP.speed[i] }], Infinity, EFFECT, caster);
    api.shield(caster, REQUIP.shield[i], FOREVER, EFFECT);
    caster.skill.splash = REQUIP.splash[i];
  },
  onBasicHit(api, caster, target) {
    const heroes = api.heroesOnBoard(caster, 'fairytail');
    if (target.hp > 0 && heroes && api.hasMark(target, 'blade') && !caster.skill[`blade${target.id}`]) {
      caster.skill[`blade${target.id}`] = 1;
      const cut = REQUIP.shred[Math.min(heroes, REQUIP.shred.length) - 1];
      api.debuff(target, { armor: cut, mr: cut }, FOREVER, 'requipBlade');
    }
    if (!caster.skill.splash) return;
    const back = api.occupant(beyond(caster, target, 1));
    if (back && back.side !== caster.side && back !== target) api.hit(caster, back, caster.stats.atk * caster.skill.splash, 'physical', `${EFFECT}Splash`);
  },
};
