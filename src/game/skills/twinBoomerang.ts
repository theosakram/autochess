import { pct } from '../traits/format';
import { beyond, enemiesOn, pathTo } from './areas';
import type { SkillDef, SkillFighter } from './types';

// Lapu-Lapu (season 8, 2g Dawnbreaker / Dauntless): two boomerangs, each flying like Nana's (through its target,
// on past it, then back). Per star, index 0 = 1★.
export const TWIN_BOOMERANG = {
  atk: [1.45, 1.45, 2], // of attack, physical, to each enemy on a boomerang's path, out and again back
  past: 2, // tiles past its target before turning back
  turn: 0.4, // seconds before they fly back
};

export const twinBoomerang: SkillDef = {
  id: 'twinboomerang',
  name: 'Twin Boomerang',
  desc:
    `Throws two boomerangs, one through its target and one through the nearest other enemy (both at the target if it's alone), ` +
    `each flying ${TWIN_BOOMERANG.past} tiles beyond and back: every enemy on a path takes {atk} of attack as physical damage ` +
    'on the way out, and again on the way back.',
  damage: { atk: 'physical' },
  values: () => ({ atk: TWIN_BOOMERANG.atk.map(pct) }),
  cast(api, caster, target) {
    const first = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (!first) return;
    const others = api.enemiesOf(caster).filter((e) => e !== first);
    const dist = (e: SkillFighter) => Math.max(Math.abs(e.x - caster.x), Math.abs(e.y - caster.y));
    const second = others.length ? others.reduce((a, b) => (dist(b) < dist(a) ? b : a)) : first;
    const raw = caster.stats.atk * TWIN_BOOMERANG.atk[caster.star - 1];
    const from = { x: caster.x, y: caster.y };
    for (const aim of [first, second]) {
      // The path is fixed when it's thrown; whoever stands on it when it passes gets hit (once per pass).
      const at = { x: aim.x, y: aim.y };
      const end = beyond(from, at, TWIN_BOOMERANG.past);
      const path = [...pathTo(from, at), ...pathTo(at, end)];
      const pass = () => {
        const struck = new Set<SkillFighter>();
        for (const e of enemiesOn(api, caster, path)) {
          if (e.hp <= 0 || struck.has(e)) continue;
          struck.add(e);
          api.hit(caster, e, raw, 'physical', 'twinboomerang');
        }
      };
      api.showProjectile(from, end, TWIN_BOOMERANG.turn, 'twinboomerang');
      pass();
      api.repeat(caster, TWIN_BOOMERANG.turn, 1, () => {
        api.showProjectile(end, from, TWIN_BOOMERANG.turn, 'twinboomerang');
        pass();
      });
    }
  },
};
