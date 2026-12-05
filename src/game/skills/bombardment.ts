import { GRID_H, GRID_W, type Point } from '../grid';
import { pct } from '../traits/format';
import { around, enemiesOn } from './areas';
import type { SkillApi, SkillDef, SkillFighter } from './types';

// Pharah (season 8, 4g Titan / Mage). Per star, index 0 = 1★.
export const BOMBARDMENT = {
  ap: [4.4, 5.05, 10.35], // of magic attack, magic, to each enemy in the 3x3 hit
  shells: 4,
  every: 1, // seconds; the first lands at once
};

const EFFECT = 'bombardment';

// The 3x3 (any centre) holding the most living enemies, centre first; ties: the centre nearest the caster.
export function crowd(api: SkillApi, f: SkillFighter): Point[] | null {
  let best: { cells: Point[]; n: number; d: number } | null = null;
  for (let x = 0; x < GRID_W; x++) {
    for (let y = 0; y < GRID_H; y++) {
      const cells = [{ x, y }, ...around({ x, y })];
      const n = enemiesOn(api, f, cells).length;
      const d = Math.max(Math.abs(x - f.x), Math.abs(y - f.y));
      if (n && (!best || n > best.n || (n === best.n && d < best.d))) best = { cells, n, d };
    }
  }
  return best?.cells ?? null;
}

export const bombardment: SkillDef = {
  id: 'bombardment',
  name: 'Bombardment',
  desc:
    `Bombards the 3x3 area with the most enemies ${BOMBARDMENT.shells} times, ${BOMBARDMENT.every}s apart (picking the area anew each time): ` +
    'every enemy there takes {ap} of magic attack as magic damage.',
  damage: { ap: 'magic' },
  values: () => ({ ap: BOMBARDMENT.ap.map(pct) }),
  cast(api, caster) {
    const raw = caster.stats.ap * BOMBARDMENT.ap[caster.star - 1];
    const shell = () => {
      const cells = crowd(api, caster);
      if (!cells) return;
      api.showProjectile(caster, cells[0], 0.3, EFFECT);
      api.showGround(cells, 0.4, EFFECT);
      for (const e of enemiesOn(api, caster, cells)) if (e.hp > 0) api.hit(caster, e, raw, 'magic', EFFECT);
    };
    shell();
    api.repeat(caster, BOMBARDMENT.every, BOMBARDMENT.shells - 1, shell);
  },
};
