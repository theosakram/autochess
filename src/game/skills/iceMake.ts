import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Gray (season 8, 4g Fairy Tail / Hunter). Per star, index 0 = 1★.
export const ICE_MAKE = {
  blades: 5, // one per enemy, picked at random; with fewer enemies, the rest go round them again
  atk: [3.6, 3.6, 11.65], // of attack per blade, physical
  // Fairy Tail: its attacks put an ice mark (one per enemy). A blade hitting an ice-marked enemy freezes it for
  // this many seconds per Fairy Tail hero on the board (orbs don't count).
  freezePerHero: 0.2,
};

const EFFECT = 'icemake';

export const iceMake: SkillDef = {
  id: 'icemake',
  name: 'Ice-Make: Blades',
  desc:
    `Makes ${ICE_MAKE.blades} ice blades and throws one at each of ${ICE_MAKE.blades} enemies (with fewer enemies, the rest go round them again): ` +
    'each deals {atk} of attack as physical damage. ' +
    `Its Fairy Mark is ice: a blade hitting an ice-marked enemy freezes it for ${ICE_MAKE.freezePerHero}s per Fairy Tail hero on the board (orbs don't count).`,
  damage: { atk: 'physical' },
  values: () => ({ atk: ICE_MAKE.atk.map(pct) }),
  cast(api, caster) {
    const pool = api.enemiesOf(caster);
    if (!pool.length) return;
    // Shuffled, then dealt out in turn.
    for (let i = pool.length - 1; i > 0; i--) {
      const j = api.random(i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const raw = caster.stats.atk * ICE_MAKE.atk[caster.star - 1];
    const freeze = ICE_MAKE.freezePerHero * api.heroesOnBoard(caster, 'fairytail');
    for (let n = 0; n < ICE_MAKE.blades; n++) {
      const e = pool[n % pool.length];
      if (e.hp <= 0) continue;
      api.showProjectile(caster, e, 0.25, EFFECT);
      if (!api.hit(caster, e, raw, 'physical', EFFECT) && freeze && api.hasMark(e, 'ice')) api.stun(e, freeze, caster);
    }
  },
};
