import { pct } from '../traits/format';
import { around, enemiesOn } from './areas';
import type { SkillDef } from './types';

// Kimmie (season 8, 4g Dragonslayer / Deadeye). Per star, index 0 = 1★.
export const KIMMIE_BLAST = {
  ap: [5.75, 5.75, 24.5], // of magic attack, magic, to each enemy in the 3x3 around its target...
  echo: 0.5, // ...and again `delay` seconds later, this share of it, on the same 3x3
  delay: 1,
  // Passive: each basic attack deals this share of a normal one (its magic attack, magic). Its attack speed is
  // locked (UnitDef.lockedSpeed): attack speed bonuses raise its magic attack instead.
  attackPower: 0.25,
};

const EFFECT = 'kimmieblast';

export const kimmieBlast: SkillDef = {
  id: 'kimmieblast',
  name: 'Overload Burst',
  desc:
    `Blasts the 3x3 around its target: each enemy there takes {ap} of magic attack as magic damage, and ${KIMMIE_BLAST.delay}s later ` +
    `the 3x3 explodes again for ${pct(KIMMIE_BLAST.echo)} of that. ` +
    `Passive: its attacks deal ${pct(KIMMIE_BLAST.attackPower)} of its magic attack. Its attack speed can't change: ` +
    'every 1% attack speed it would gain (or lose) is 1% of its base magic attack instead.',
  damage: { ap: 'magic' },
  values: () => ({ ap: KIMMIE_BLAST.ap.map(pct) }),
  volley: () => ({ shots: 1, power: KIMMIE_BLAST.attackPower }),
  cast(api, caster, target) {
    const victim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (!victim) return;
    const zone = [{ x: victim.x, y: victim.y }, ...around(victim)];
    const raw = caster.stats.ap * KIMMIE_BLAST.ap[caster.star - 1];
    const blast = (share: number) => {
      api.showGround(zone, 0.3, EFFECT);
      for (const e of enemiesOn(api, caster, zone)) if (e.hp > 0) api.hit(caster, e, raw * share, 'magic', EFFECT);
    };
    blast(1);
    api.repeat(caster, KIMMIE_BLAST.delay, 1, () => blast(KIMMIE_BLAST.echo));
  },
};
