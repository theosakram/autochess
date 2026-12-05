import { pct } from '../traits/format';
import { aheadStrip, enemiesOn } from './areas';
import type { SkillDef } from './types';

// Agus (season 8, 4g Titan / Weapon Master). Per star, index 0 = 1★.
export const TWIN_SLASH = {
  atk: [1.35, 2, 7], // of attack per slash, physical, to each enemy in the 3x1 row in front
  slashes: 2,
  gap: 0.3, // seconds between them
  // Passive: the first time it would die each fight, it can't die for `seconds` and gains `speed` attack speed for `speedSeconds`.
  undying: { seconds: 1, speed: 0.4, speedSeconds: 3 },
};

const EFFECT = 'twinslash';

export const twinSlash: SkillDef = {
  id: 'twinslash',
  name: 'Twin Slash',
  desc:
    `Slashes the 3x1 row in front of it ${TWIN_SLASH.slashes} times, ${TWIN_SLASH.gap}s apart, each dealing {atk} of attack as physical damage to every enemy there. ` +
    `Passive: the first time it would die each fight, it can't die for ${TWIN_SLASH.undying.seconds}s and gains ` +
    `+${pct(TWIN_SLASH.undying.speed)} attack speed for ${TWIN_SLASH.undying.speedSeconds}s.`,
  damage: { atk: 'physical' },
  values: () => ({ atk: TWIN_SLASH.atk.map(pct) }),
  undying: TWIN_SLASH.undying,
  cast(api, caster) {
    const front = caster.y + (caster.side === 0 ? -1 : 1);
    const row = aheadStrip(caster).filter((c) => c.y === front);
    const raw = caster.stats.atk * TWIN_SLASH.atk[caster.star - 1];
    const slash = () => {
      for (const e of enemiesOn(api, caster, row)) if (e.hp > 0) api.hit(caster, e, raw, 'physical', EFFECT);
    };
    slash();
    api.repeat(caster, TWIN_SLASH.gap, TWIN_SLASH.slashes - 1, slash);
  },
};
