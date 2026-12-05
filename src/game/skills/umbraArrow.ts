import { pct } from '../traits/format';
import type { SkillDef } from './types';

// Selena (2g Necromancer / Stargazer, season 8): one heavy magic projectile at its target. Per star, index 0 = 1★.
export const UMBRA_ARROW = {
  ap: [8, 8, 9.5], // of magic attack, magic
};

export const umbraArrow: SkillDef = {
  id: 'umbraarrow',
  name: 'Umbra Arrow',
  desc: 'Looses a shadow arrow at its target for {ap} of magic attack as magic damage.',
  damage: { ap: 'magic' },
  values: () => ({ ap: UMBRA_ARROW.ap.map(pct) }),
  cast(api, caster, target) {
    const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (!victim) return;
    api.showProjectile(caster, victim, 0.3, 'umbraarrow');
    api.hit(caster, victim, caster.stats.ap * UMBRA_ARROW.ap[caster.star - 1], 'magic', 'umbraarrow');
  },
};
