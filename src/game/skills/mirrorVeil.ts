import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Valentina (5g Spectre / Mage): dashes away like Lunox, firing missiles, and leaves copies behind. Per star, index 0 = 1★.
export const MIRROR_VEIL = {
  copy: 'valentinacopy',
  ap: [1.4, 1.9, 6.1], // of magic attack, magic, per missile
  missiles: 6,
  share: [0.5, 0.6, 0.8], // of her max hp and magic attack: a copy's
  maxCopies: 3,
};

export const mirrorVeil: SkillDef = {
  id: 'mirrorveil',
  name: 'Mirror Veil',
  desc:
    `Dashes to a safe location, firing ${MIRROR_VEIL.missiles} missiles at random enemies on the way, each for {ap} of magic attack as magic damage. ` +
    `Leaves a copy of herself behind (at most ${MIRROR_VEIL.maxCopies}), with {share} of her max HP and magic attack, that fights on its own. ` +
    `At 3★ she leaves all ${MIRROR_VEIL.maxCopies} at once.`,
  damage: { ap: 'magic' },
  values: () => ({ ap: MIRROR_VEIL.ap.map(pct), share: MIRROR_VEIL.share.map(pct) }),
  cast(api, caster) {
    const M = MIRROR_VEIL;
    const i = caster.star - 1;
    const from = { x: caster.x, y: caster.y };
    const safe = api.safestCell(caster);
    if (safe.x !== caster.x || safe.y !== caster.y) api.dashTo(caster, safe);
    for (let n = 0; n < M.missiles; n++) {
      const pool = api.enemiesOf(caster);
      if (!pool.length) break;
      const target = pool[api.random(pool.length)];
      api.showProjectile(from, target, 0.2, 'mirrorveil');
      api.hit(caster, target, caster.stats.ap * M.ap[i], 'magic', 'mirrorveil');
    }
    const have = api.minionsOf(caster).length;
    const make = Math.min(caster.star === 3 ? M.maxCopies : 1, M.maxCopies - have);
    for (let n = 0; n < make; n++) api.summon(caster, M.copy, { hpShare: M.share[i], atk: caster.stats.ap * M.share[i], at: from });
  },
};
