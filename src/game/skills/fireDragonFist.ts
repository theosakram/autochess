import { pct } from '../traits/format';
import { GRID_H, GRID_W, type Point } from '../grid';
import { aheadStrip, enemiesOn } from './areas';
import type { SkillDef } from './types';

// Natsu (season 8, 5g Fairy Tail / Fighter). Per star, index 0 = 1★.
export const FIRE_DRAGON = {
  // Active: a punch on the 3x3 that starts at its target (the middle of the near row) and goes away from it.
  atk: [1.65, 1.7, 14.65], // of attack, physical, to each enemy there...
  missing: [0.2, 0.25, 0.3], // ...plus this share of that enemy's missing hp
  // Passive: hybrid lifesteal all fight.
  lifesteal: [0.15, 0.3, 0.45],
  // Passive: every `every`-th attack also blasts the 3x1 row in front of it.
  every: [4, 4, 1],
  blast: [0.65, 0.7, 12.65], // of attack, physical, to each enemy in that row
  // Fairy Tail: its attacks put a fire mark (one per enemy). Its skill's hits on a fire-marked enemy deal this much more
  // of its attack as true damage, by how many Fairy Tail heroes are on the board (1, ... 6+; orbs don't count).
  fire: [0.35, 0.7, 1.05, 1.4, 1.75, 2.1],
};

const EFFECT = 'firedragon';

// The 3x3 with `to` in the middle of its near row, reaching 2 rows further away from `from` (along the main direction).
export function punchZone(from: Point, to: Point): Point[] {
  const dx = Math.sign(to.x - from.x);
  const dy = Math.sign(to.y - from.y);
  const vertical = Math.abs(to.y - from.y) >= Math.abs(to.x - from.x);
  const cells: Point[] = [];
  for (let depth = 0; depth < 3; depth++) {
    for (let side = -1; side <= 1; side++) {
      const p = vertical ? { x: to.x + side, y: to.y + dy * depth } : { x: to.x + dx * depth, y: to.y + side };
      if (p.x >= 0 && p.y >= 0 && p.x < GRID_W && p.y < GRID_H) cells.push(p);
    }
  }
  return cells;
}

export const fireDragonFist: SkillDef = {
  id: 'firedragon',
  name: 'Fire Dragon Fist',
  desc:
    'Punches a 3x3 starting at its target and reaching 2 rows behind it: every enemy there takes {atk} of attack plus {missing} of its missing HP as physical damage. ' +
    'Passive: {lifesteal} hybrid lifesteal; every {every} attacks, that attack also blasts the 3x1 row in front of it for {blast} of attack as physical damage. ' +
    `Its Fairy Mark is fire: its skill's hits on a fire-marked enemy deal ${FIRE_DRAGON.fire.map(pct).join('/')} of its attack more as true damage, ` +
    "for 1/2/3/4/5/6+ Fairy Tail heroes on the board (orbs don't count).",
  damage: { atk: 'physical', missing: 'physical', blast: 'physical' },
  values: () => ({
    atk: FIRE_DRAGON.atk.map(pct),
    missing: FIRE_DRAGON.missing.map(pct),
    lifesteal: FIRE_DRAGON.lifesteal.map(pct),
    every: FIRE_DRAGON.every.map(String),
    blast: FIRE_DRAGON.blast.map(pct),
  }),
  atStart(api, caster) {
    const ls = FIRE_DRAGON.lifesteal[caster.star - 1];
    api.buff(caster, [{ stat: 'lifesteal', add: ls }, { stat: 'spellLifesteal', add: ls }], Infinity, `${EFFECT}Leech`, caster);
  },
  afterAttack(api, caster) {
    const i = caster.star - 1;
    caster.skill.attacks = (caster.skill.attacks ?? 0) + 1;
    if (caster.skill.attacks % FIRE_DRAGON.every[i] !== 0) return;
    const front = caster.y + (caster.side === 0 ? -1 : 1);
    const row = aheadStrip(caster).filter((c) => c.y === front);
    api.showGround(row, 0.3, `${EFFECT}Blast`);
    for (const e of enemiesOn(api, caster, row)) if (e.hp > 0) api.hit(caster, e, caster.stats.atk * FIRE_DRAGON.blast[i], 'physical', `${EFFECT}Blast`);
  },
  cast(api, caster, target) {
    const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (!victim) return;
    const i = caster.star - 1;
    const heroes = api.heroesOnBoard(caster, 'fairytail');
    const fire = heroes ? FIRE_DRAGON.fire[Math.min(heroes, FIRE_DRAGON.fire.length) - 1] : 0;
    const zone = punchZone(caster, victim);
    api.showGround(zone, 0.4, EFFECT);
    for (const e of enemiesOn(api, caster, zone)) {
      const burning = fire && api.hasMark(e, 'fire');
      if (api.hit(caster, e, caster.stats.atk * FIRE_DRAGON.atk[i] + (e.maxHp - e.hp) * FIRE_DRAGON.missing[i], 'physical', EFFECT)) continue;
      if (burning) api.hit(caster, e, caster.stats.atk * fire, 'pure', `${EFFECT}Fire`);
    }
  },
};
