import { GRID_H, GRID_W, type Point } from '../grid';
import { pct } from '../traits/format';
import { around, enemiesOn } from './areas';
import { crowdedCell } from './mechaWhirl';
import type { SkillApi, SkillDef, SkillFighter } from './types';

// Tereza (season 8, 5g Dawnbreaker / Defender). Per star, index 0 = 1★.
export const PENALTY_ZONE = {
  // Active: leaps to the most enemies (at 3 stars: the middle of the board). Enemies in the zone (the 3x3 around
  // where it lands; at 3 stars, the whole board) are stunned and hit, and it gains a shield.
  stun: 0.6,
  atk: [0.85, 0.9, 6.6], // of attack, physical
  shield: [0.1, 0.15, 0.25], // of its max hp
  shieldSeconds: 4, // shortcut: not given; a typical shield length, until a number is set
  // The penalty: every enemy caught in the zone takes this every `every` seconds, `strikes` times, wherever it goes.
  penalty: [0.7, 0.7, 5], // of attack, physical
  every: 0.5,
  strikes: [3, 3, 5],
  // Passive: its basic attacks also hit every other enemy next to it, for the same damage.
};

const EFFECT = 'penaltyzone';

// The free cell nearest the middle of the board (its own cell counts as free); ties: the one nearest it.
function middle(api: SkillApi, f: SkillFighter): Point {
  const cells: Point[] = [];
  for (let x = 0; x < GRID_W; x++) for (let y = 0; y < GRID_H; y++) cells.push({ x, y });
  const d = (p: Point) => Math.hypot(p.x - (GRID_W - 1) / 2, p.y - (GRID_H - 1) / 2);
  const near = (p: Point) => Math.hypot(p.x - f.x, p.y - f.y);
  return cells.filter((p) => !api.occupant(p) || (p.x === f.x && p.y === f.y)).sort((a, b) => d(a) - d(b) || near(a) - near(b))[0];
}

export const penaltyZone: SkillDef = {
  id: 'penaltyzone',
  name: 'Penalty Zone',
  desc:
    'Leaps to the spot with the most enemies around it and turns the 3x3 there into a penalty zone: enemies in it are stunned ' +
    `for ${PENALTY_ZONE.stun}s and take {atk} of attack as physical damage, and it gains a shield of {shield} of its max HP for ` +
    `${PENALTY_ZONE.shieldSeconds}s. Every enemy caught takes {penalty} of attack as physical damage every ${PENALTY_ZONE.every}s, ` +
    '{strikes} times, even after leaving the zone. At 3 stars it leaps to the middle of the board and the whole board is the zone. ' +
    'Passive: its attacks also hit every other enemy next to it.',
  damage: { atk: 'physical', penalty: 'physical' },
  values: () => ({
    atk: PENALTY_ZONE.atk.map(pct),
    shield: PENALTY_ZONE.shield.map(pct),
    penalty: PENALTY_ZONE.penalty.map(pct),
    strikes: PENALTY_ZONE.strikes.map(String),
  }),
  onBasicHit(api, caster, target) {
    for (const e of enemiesOn(api, caster, around(caster))) {
      if (e !== target && e.hp > 0) api.basicHit(caster, e, caster.stats.atk, 'physical', `${EFFECT}Swing`);
    }
  },
  cast(api, caster) {
    const P = PENALTY_ZONE;
    const i = caster.star - 1;
    const whole = caster.star >= 3;
    const to = whole ? middle(api, caster) : crowdedCell(api, caster);
    if (to && (to.x !== caster.x || to.y !== caster.y)) api.dashTo(caster, to, undefined, EFFECT);
    const zone = whole ? null : [{ x: caster.x, y: caster.y }, ...around(caster)];
    const caught = zone ? enemiesOn(api, caster, zone) : api.enemiesOf(caster);
    if (zone) api.showGround(zone, P.every * P.strikes[i], EFFECT);
    for (const e of caught) {
      if (api.hit(caster, e, caster.stats.atk * P.atk[i], 'physical', EFFECT)) continue;
      api.stun(e, P.stun, caster);
    }
    api.shield(caster, caster.maxHp * P.shield[i], P.shieldSeconds, `${EFFECT}Shield`);
    api.repeat(caster, P.every, P.strikes[i], () => {
      for (const e of caught) if (e.hp > 0) api.hit(caster, e, caster.stats.atk * P.penalty[i], 'physical', `${EFFECT}Strike`);
    });
  },
};
