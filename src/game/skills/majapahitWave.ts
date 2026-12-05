import { pct } from '../traits/format';
import { GRID_H, GRID_W } from '../grid';
import type { SkillDef } from './types';

// Gadjah Mada (Plane Wanderer, Defender), season 8: a wave the width of the board that rolls slowly away from him
// toward the enemy, a row at a time, over half the board (the whole board at 3★). Per star, index 0 = 1★.
export const MAJAPAHIT_WAVE = {
  ap: [2, 3, 10], // of magic attack, magic, to each enemy it rolls over (once per wave)
  stun: 1, // seconds
  rows: [GRID_H / 2, GRID_H / 2, GRID_H], // how far it rolls
  step: 0.4, // seconds per row: slow
};

const EFFECT = 'majapahitwave';

export const majapahitWave: SkillDef = {
  id: 'majapahitwave',
  name: 'Wave of Majapahit',
  desc:
    `Sends a wave the width of the board rolling slowly away from him, one row every ${MAJAPAHIT_WAVE.step}s, across {reach} of the board. ` +
    `Each enemy it rolls over takes {ap} of magic attack as magic damage and is stunned for ${MAJAPAHIT_WAVE.stun}s.`,
  damage: { ap: 'magic' },
  values: () => ({ ap: MAJAPAHIT_WAVE.ap.map(pct), reach: MAJAPAHIT_WAVE.rows.map((r) => (r >= GRID_H ? 'all' : 'half')) }),
  cast(api, caster) {
    const W = MAJAPAHIT_WAVE;
    const i = caster.star - 1;
    const dir = caster.side === 0 ? -1 : 1; // toward the enemy half (home is the bottom)
    const hit = new Set<number>();
    let row = caster.y;
    api.repeat(caster, W.step, W.rows[i], () => {
      row += dir;
      if (row < 0 || row >= GRID_H) return;
      const cells = Array.from({ length: GRID_W }, (_, x) => ({ x, y: row }));
      api.showGround(cells, W.step, EFFECT);
      for (const c of cells) {
        const e = api.occupant(c);
        if (!e || e.side === caster.side || hit.has(e.id)) continue;
        hit.add(e.id);
        if (!api.hit(caster, e, caster.stats.ap * W.ap[i], 'magic', EFFECT)) api.stun(e, W.stun, caster);
      }
    });
  },
};
