import { pct } from '../traits/format';
import { aheadStrip, enemiesOn } from './areas';
import type { SkillDef } from './types';

// Marsha (2g Dragonslayer / Fighter, season 8): a punch into the 3x1 row in front of her, then a short frenzy.
// Per star, index 0 = 1★.
export const DRAGONBREAKER = {
  atk: [4, 4, 5.5], // of attack, physical, to each enemy in the row
  speed: 0.65, // attack speed, after
  lifesteal: 0.05, // hybrid lifesteal, after
  seconds: 2,
};

const EFFECT = 'dragonbreaker';

export const dragonbreakerPunch: SkillDef = {
  id: 'dragonbreaker',
  name: 'Dragonbreaker',
  desc:
    'Punches the 3x1 row in front of her for {atk} of attack as physical damage to each enemy there, ' +
    `then gains +${pct(DRAGONBREAKER.speed)} attack speed and ${pct(DRAGONBREAKER.lifesteal)} hybrid lifesteal for ${DRAGONBREAKER.seconds}s.`,
  damage: { atk: 'physical' },
  values: () => ({ atk: DRAGONBREAKER.atk.map(pct) }),
  cast(api, caster) {
    const D = DRAGONBREAKER;
    const front = caster.y + (caster.side === 0 ? -1 : 1);
    const row = aheadStrip(caster).filter((c) => c.y === front);
    for (const e of enemiesOn(api, caster, row)) api.hit(caster, e, caster.stats.atk * D.atk[caster.star - 1], 'physical', EFFECT);
    api.buff(
      caster,
      [
        { stat: 'attackSpeed', add: D.speed },
        { stat: 'lifesteal', add: D.lifesteal },
        { stat: 'spellLifesteal', add: D.lifesteal },
      ],
      D.seconds,
      EFFECT,
      caster,
    );
  },
};
