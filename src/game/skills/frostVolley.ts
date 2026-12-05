import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Irina (season 8, 2g Frost Rider / Deadeye; a rider). Per star, index 0 = 1★.
export const FROST_VOLLEY = {
  shots: 3, // passive: every basic attack is this many shots, each a basic hit (each sets off item effects)
  shot: 0.35, // of attack, each shot of a normal attack
  enhanced: [3.75, 3.75, 4.9], // of attack, a whole attack while active (split over its shots)
  seconds: 5,
};

export const frostVolley: SkillDef = {
  id: 'frostvolley',
  name: 'Frost Volley',
  desc:
    `Passive: each basic attack fires ${FROST_VOLLEY.shots} shots of {shot} of attack, each one setting off item effects. ` +
    `Active: for ${FROST_VOLLEY.seconds}s, each of its attacks deals {enhanced} of attack (over its ${FROST_VOLLEY.shots} shots).`,
  damage: { shot: 'attack', enhanced: 'attack' },
  values: () => ({ shot: [pct(FROST_VOLLEY.shot)], enhanced: FROST_VOLLEY.enhanced.map(pct) }),
  volley(caster) {
    const F = FROST_VOLLEY;
    return { shots: F.shots, power: caster.skill.active ? F.enhanced[caster.star - 1] / F.shots : F.shot };
  },
  cast(api, caster) {
    // A recast refreshes the window: only the latest cast's timer ends it.
    const cast = (caster.skill.casts ?? 0) + 1;
    caster.skill.casts = cast;
    caster.skill.active = 1;
    api.showMarks(caster, 1, 'frostvolley');
    api.repeat(caster, FROST_VOLLEY.seconds, 1, () => {
      if (caster.skill.casts !== cast) return;
      caster.skill.active = 0;
      api.showMarks(caster, 0, 'frostvolley');
    });
  },
};
