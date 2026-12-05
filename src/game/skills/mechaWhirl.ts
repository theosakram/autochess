import { GRID_H, GRID_W, type Point } from '../grid';
import { pct } from '../traits/format';
import { around, coneAhead, enemiesOn } from './areas';
import type { SkillApi, SkillDef, SkillFighter } from './types';

// Balman, season 8 (5g Dauntless / Titan). Per star, index 0 = 1★.
export const MECHA_WHIRL = {
  // Passive: it never walks or basic-attacks. Every second it spins, hitting every enemy around it with a full
  // attack (on-attack effects, mana); with no enemy around, it first dashes to the free cell with the most around.
  spin: [0.9, 0.9, 1.65], // of attack, per enemy per second
  every: 1, // seconds
  // Active: a cone smash toward its target (Lola's cone), physical; a shield for each enemy hit.
  smash: [3.7, 3.7, 12],
  depth: 2,
  shield: [0.05, 0.05, 0.07], // of max hp, per enemy hit
  shieldSeconds: 4,
};

const EFFECT = 'mechawhirl';

// The free cell with the most living enemies around it (ties: the closest to `f`), or null if none has any.
export function crowdedCell(api: SkillApi, f: SkillFighter): Point | null {
  let best: Point | null = null;
  let bestN = 0;
  let bestD = Infinity;
  for (let x = 0; x < GRID_W; x++) {
    for (let y = 0; y < GRID_H; y++) {
      const p = { x, y };
      if (api.occupant(p)) continue;
      const n = enemiesOn(api, f, around(p)).length;
      const d = Math.max(Math.abs(x - f.x), Math.abs(y - f.y));
      if (n > bestN || (n === bestN && n > 0 && d < bestD)) [best, bestN, bestD] = [p, n, d];
    }
  }
  return best;
}

export const mechaWhirl: SkillDef = {
  id: 'mechawhirl',
  name: 'Mecha Whirl',
  desc:
    `Smashes a cone opening out toward its target (${MECHA_WHIRL.depth} rows deep, widening): every enemy in it takes {smash} of attack as physical damage, ` +
    `and it gains a shield of {shield} of its max HP for each enemy hit, for ${MECHA_WHIRL.shieldSeconds}s. ` +
    `Passive: it never walks or basic-attacks. Instead it spins, hitting every enemy around it for {spin} of attack each second; ` +
    'each hit counts as an attack (on-attack effects, mana). With no enemy around, it first dashes to where the most enemies are.',
  damage: { smash: 'physical', spin: 'physical' },
  values: () => ({ smash: MECHA_WHIRL.smash.map(pct), shield: MECHA_WHIRL.shield.map(pct), spin: MECHA_WHIRL.spin.map(pct) }),
  atStart(api, caster) {
    api.stance(caster, { rooted: true, noBasic: true });
    api.repeat(caster, MECHA_WHIRL.every, Infinity, () => {
      if (!api.canAct(caster)) return;
      if (!enemiesOn(api, caster, around(caster)).length) {
        const to = crowdedCell(api, caster);
        if (!to) return;
        api.dashTo(caster, to, undefined, EFFECT);
      }
      api.showGround(around(caster), 0.4, EFFECT);
      for (const e of enemiesOn(api, caster, around(caster))) if (e.hp > 0) api.attack(caster, e, MECHA_WHIRL.spin[caster.star - 1]);
    });
  },
  cast(api, caster, target) {
    const i = caster.star - 1;
    const toward = target.hp > 0 ? target : (api.nearestEnemy(caster) ?? target);
    let hits = 0;
    for (const e of enemiesOn(api, caster, coneAhead(caster, toward, MECHA_WHIRL.depth))) {
      api.hit(caster, e, caster.stats.atk * MECHA_WHIRL.smash[i], 'physical', EFFECT);
      hits++;
    }
    if (hits) api.shield(caster, caster.maxHp * MECHA_WHIRL.shield[i] * hits, MECHA_WHIRL.shieldSeconds, EFFECT);
  },
};
