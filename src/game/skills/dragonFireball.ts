import { pct } from '../traits/format';
import { enemiesOn } from './areas';
import { crowd } from './bombardment';
import type { SkillDef } from './types';

// Valar (season 8, 3g Dragonslayer / Stargazer). Per star, index 0 = 1★.
export const DRAGON_FIREBALL = {
  // Active: a fireball at the 3x3 with the most enemies (it lands on the centre); the 3x3 is then fixed.
  impact: [1.45, 1.5, 2], // of magic attack, magic, to each enemy in it
  burn: [0.25, 0.3, 0.35], // ...then this, every `every` seconds, `burns` times...
  every: 0.25,
  burns: 3,
  explode: [3, 3, 4], // ...then it explodes for this
  // Passive: when the fight starts, the allies directly left and right of it get this share more attack and magic attack.
  sideAtk: 0.1,
};

const EFFECT = 'dragonfireball';

export const dragonFireball: SkillDef = {
  id: 'dragonfireball',
  name: 'Dragon Fireball',
  desc:
    'Throws a fireball at the 3x3 with the most enemies: each enemy in it takes {impact} of magic attack as magic damage, ' +
    `then {burn} every ${DRAGON_FIREBALL.every}s, ${DRAGON_FIREBALL.burns} times, then it explodes for {explode}, all as magic damage. ` +
    `Passive: when the fight starts, the allies directly left and right of it get +${pct(DRAGON_FIREBALL.sideAtk)} attack and magic attack for the fight.`,
  damage: { impact: 'magic', burn: 'magic', explode: 'magic' },
  values: () => ({ impact: DRAGON_FIREBALL.impact.map(pct), burn: DRAGON_FIREBALL.burn.map(pct), explode: DRAGON_FIREBALL.explode.map(pct) }),
  atStart(api, caster) {
    for (const dx of [-1, 1]) {
      const ally = api.occupant({ x: caster.x + dx, y: caster.y });
      if (!ally || ally.side !== caster.side) continue;
      const mods = [
        { stat: 'atk' as const, add: Math.round(ally.stats.atk * DRAGON_FIREBALL.sideAtk) },
        { stat: 'ap' as const, add: Math.round(ally.stats.ap * DRAGON_FIREBALL.sideAtk) },
      ];
      api.buff(ally, mods, Infinity, `${EFFECT}Rally`, caster);
    }
  },
  cast(api, caster) {
    const D = DRAGON_FIREBALL;
    const i = caster.star - 1;
    const zone = crowd(api, caster);
    if (!zone) return;
    const blast = (share: number) => {
      for (const e of enemiesOn(api, caster, zone)) if (e.hp > 0) api.hit(caster, e, caster.stats.ap * share, 'magic', EFFECT);
    };
    api.showProjectile(caster, zone[0], 0.3, EFFECT);
    api.showGround(zone, D.every * (D.burns + 1), EFFECT);
    blast(D.impact[i]);
    let n = 0;
    api.repeat(caster, D.every, D.burns + 1, () => blast(++n <= D.burns ? D.burn[i] : D.explode[i]));
  },
};
