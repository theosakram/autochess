import { pct } from '../traits/format';
import { MYTH_MADE_FLESH, mythMadeFlesh } from './mythMadeFlesh';
import type { SkillApi, SkillDef } from './types';

// Lucy (season 8, 4g Fairy Tail / Mage): Vex's Myth Made Flesh (season 7), with a spirit Fairy Mark. She can't be
// Storyweaver's protagonist (no Storyweaver in season 8), so that part never comes up.
export const SPIRIT_MARK = {
  // Fairy Tail: her attacks put a spirit mark (one per enemy). The first time her skill hits a spirit-marked enemy,
  // it loses this share of its attack and magic attack for the fight, by how many Fairy Tail heroes are on the board
  // (1, ... 6+; orbs don't count).
  weaken: [0.05, 0.15, 0.25, 0.35, 0.45, 0.55],
};

export const spiritMythFlesh: SkillDef = {
  ...mythMadeFlesh,
  id: 'mythmadeflesh8',
  desc:
    'Drops a Myth Beast like a meteor on the spot with the most enemies around it: enemies in the 3x3 take {landing} of magic attack ' +
    'as magic damage and are stunned for {stun}s. ' +
    `The beast (with ${pct(MYTH_MADE_FLESH.hp)} of its max HP) then fights on its own, attacking with {atk} of its magic attack. ` +
    `Its Fairy Mark is spirit: the first time this skill hits a spirit-marked enemy, it loses ${SPIRIT_MARK.weaken.map(pct).join('/')} ` +
    "of its attack and magic attack for the fight, for 1/2/3/4/5/6+ Fairy Tail heroes on the board (orbs don't count).",
  damage: { landing: 'magic' },
  values: () => ({ landing: MYTH_MADE_FLESH.landing.map(pct), stun: MYTH_MADE_FLESH.stun.map(String), atk: MYTH_MADE_FLESH.atk.map(pct) }),
  cast(api, caster, target) {
    const heroes = api.heroesOnBoard(caster, 'fairytail');
    // The same skill, watching its own hits for spirit marks.
    const watched: SkillApi = {
      ...api,
      hit: (source, e, raw, type, effect) => {
        const killed = api.hit(source, e, raw, type, effect);
        if (!killed && heroes && source === caster && api.hasMark(e, 'spirit') && !caster.skill[`spirit${e.id}`]) {
          caster.skill[`spirit${e.id}`] = 1;
          const share = SPIRIT_MARK.weaken[Math.min(heroes, SPIRIT_MARK.weaken.length) - 1];
          api.buff(e, [{ stat: 'atk', add: -Math.round(e.stats.atk * share) }, { stat: 'ap', add: -Math.round(e.stats.ap * share) }], Infinity, 'spiritMark', caster);
        }
        return killed;
      },
    };
    mythMadeFlesh.cast(watched, caster, target);
  },
};
