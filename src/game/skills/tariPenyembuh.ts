import { pct } from '../traits/format';
import { loveBeam } from './areas';
import type { SkillDef } from './types';

// Angela (2g Gustiwana / Scavenger): a healer. Per star, index 0 = 1★.
export const TARI_PENYEMBUH = {
  heal: [1.6, 1.6, 2.2], // of its magic attack, healed to each ally on the beam
  ap: [1.6, 1.6, 2.2], // of its magic attack, magic damage to each enemy on the beam
};
// Season 8's Angela (1g Dawnbreaker / Scavenger): the same beam, her own numbers.
export const TARI_PENYEMBUH_8 = {
  heal: [1, 1, 1.5],
  ap: [3, 3, 4.5],
};

const beam = (id: string, N: { heal: number[]; ap: number[] }): SkillDef => ({
  id,
  name: 'Love Beam',
  desc:
    'Fires a Love Beam through its target to the edge of the board, 2 rows wide: allies in its path are healed {heal} of magic attack, ' +
    'enemies in it take {ap} of magic attack as magic damage.',
  damage: { ap: 'magic' },
  values: () => ({ heal: N.heal.map(pct), ap: N.ap.map(pct) }),
  cast(api, caster, target) {
    const aim = target.hp > 0 ? target : api.nearestEnemy(caster);
    if (!aim || (aim.x === caster.x && aim.y === caster.y)) return;
    const i = caster.star - 1;
    for (const c of loveBeam(api, caster, aim)) {
      const there = api.occupant(c);
      if (!there) continue;
      if (there.side === caster.side) api.heal(there, caster.stats.ap * N.heal[i], caster);
      else api.hit(caster, there, caster.stats.ap * N.ap[i], 'magic', 'lovebeam');
    }
  },
});

export const tariPenyembuh = beam('taripenyembuh', TARI_PENYEMBUH);
export const tariPenyembuh8 = beam('taripenyembuh8', TARI_PENYEMBUH_8);
