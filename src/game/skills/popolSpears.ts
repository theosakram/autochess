import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Popol (season 8, 5g Frost Rider / Phasewarper; a rider). Per star, index 0 = 1★.
export const POPOL_SPEARS = {
  spears: 27,
  every: 0.1, // shortcut: not given; 27 spears over 2.7s while it keeps fighting, until a pace is set
  atk: [0.5, 0.5, 4], // of attack, physical, each spear to a random enemy
  freeze: [0.15, 0.3, 0.45], // seconds, each spear; the next damage breaks it
  shatter: [0.5, 0.5, 2.5], // of attack, physical, when a frozen enemy takes damage
  wolves: 27, // 3★ only: each charges a random enemy, all at once when it casts
  wolf: 8, // of attack, physical
};

const EFFECT = 'popolspear';

export const popolSpears: SkillDef = {
  id: EFFECT,
  name: 'Glacial Spears',
  desc:
    `Throws ${POPOL_SPEARS.spears} spears, one every ${POPOL_SPEARS.every}s, at random enemies while it keeps fighting. ` +
    'Each deals {atk} of attack as physical damage and freezes for {freeze}s. ' +
    'A frozen enemy that takes damage thaws at once and takes {shatter} of attack as physical damage. ' +
    `At 3★ it is immune to crowd control while it throws, and also sends ${POPOL_SPEARS.wolves} wolves charging over the whole board, each dealing ${pct(POPOL_SPEARS.wolf)} of attack as physical damage to a random enemy.`,
  damage: { atk: 'physical', shatter: 'physical' },
  values: () => ({ atk: POPOL_SPEARS.atk.map(pct), freeze: POPOL_SPEARS.freeze.map(String), shatter: POPOL_SPEARS.shatter.map(pct) }),
  cast(api, caster) {
    const P = POPOL_SPEARS;
    const i = caster.star - 1;
    const pick = () => {
      const foes = api.enemiesOf(caster);
      return foes.length ? foes[api.random(foes.length)] : null;
    };
    if (caster.star === 3) {
      api.ccImmune(caster, P.spears * P.every);
      for (let n = 0; n < P.wolves; n++) {
        const e = pick();
        if (e) api.hit(caster, e, caster.stats.atk * P.wolf, 'physical', `${EFFECT}Wolf`);
      }
    }
    api.repeat(caster, P.every, P.spears, () => {
      const e = pick();
      if (!e) return;
      api.showProjectile(caster, e, P.every, EFFECT);
      if (!api.hit(caster, e, caster.stats.atk * P.atk[i], 'physical', EFFECT))
        api.brittleFreeze(e, P.freeze[i], caster, caster.stats.atk * P.shatter[i], EFFECT);
    });
  },
};
