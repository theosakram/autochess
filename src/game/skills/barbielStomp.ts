import { pct } from '../traits/format';
import { aheadStrip, enemiesOn, pathTo } from './areas';
import { crowdedCell } from './mechaWhirl';
import type { SkillDef } from './types';

// Barbiel (season 8, 3g Frost Rider / Defender; a mount, the horse). Per star, index 0 = 1★.
export const BARBIEL_STOMP = {
  atk: [4.95, 4.95, 7.5], // of attack, physical, to enemies in the 3x1 row in front
  stun: 0.5,
  // Ridden: when its rider casts, it charges to the spot with the most enemies around it, stunning every enemy it
  // passes through, stays there a while, then rides back.
  chargeStun: 1,
  stay: 2, // seconds
};

const EFFECT = 'barbielstomp';

export const barbielStomp: SkillDef = {
  id: EFFECT,
  name: 'Stampede',
  desc:
    `Stomps the 3x1 row in front of it: enemies there take {atk} of attack as physical damage and are stunned for ${BARBIEL_STOMP.stun}s. ` +
    `Ridden: each time its rider casts, it charges to the spot with the most enemies around it, stunning every enemy in its path for ${BARBIEL_STOMP.chargeStun}s, ` +
    `stays there ${BARBIEL_STOMP.stay}s, then rides back to where it started.`,
  damage: { atk: 'physical' },
  values: () => ({ atk: BARBIEL_STOMP.atk.map(pct) }),
  cast(api, caster) {
    const front = caster.y + (caster.side === 0 ? -1 : 1);
    const row = aheadStrip(caster).filter((c) => c.y === front);
    api.showGround(row, 0.3, EFFECT);
    for (const e of enemiesOn(api, caster, row)) {
      api.hit(caster, e, caster.stats.atk * BARBIEL_STOMP.atk[caster.star - 1], 'physical', EFFECT);
      if (e.hp > 0) api.stun(e, BARBIEL_STOMP.stun, caster);
    }
  },
  ridden(api, rider) {
    // Away on a charge already: a cast meanwhile doesn't start another.
    if (rider.skill.charging) return;
    const to = crowdedCell(api, rider);
    if (!to) return;
    const home = { x: rider.x, y: rider.y };
    for (const e of enemiesOn(api, rider, pathTo(home, to))) api.stun(e, BARBIEL_STOMP.chargeStun, rider);
    api.dashTo(rider, to, undefined, `${EFFECT}Charge`);
    api.stance(rider, { rooted: true });
    rider.skill.charging = 1;
    api.repeat(rider, BARBIEL_STOMP.stay, 1, () => {
      rider.skill.charging = 0;
      api.stance(rider, { rooted: false });
      // Back home, unless someone has taken the spot meanwhile (then it fights on from where it is).
      if (!api.occupant(home)) api.dashTo(rider, home, undefined, `${EFFECT}Charge`);
    });
  },
};
