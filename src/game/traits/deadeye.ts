import { pct } from './format';
import type { TraitDef } from './types';

// Per level, index 0 = first breakpoint. Tune with `bun run balance`.
export const DEADEYE = {
  critChance: [0.05, 0.1, 0.2], // every ally, basic attacks only
  memberChance: [0.15, 0.25, 0.4], // extra crit chance for Deadeyes
  critDamage: [0.3, 0.6, 1.2], // extra crit damage for Deadeyes, on top of the base 150%
};

export const deadeye: TraitDef = {
  id: 'deadeye',
  name: 'Deadeye',
  kind: 'role',
  breakpoints: [2, 4, 6],
  desc: 'All allies gain {chance} crit chance on basic attacks. Deadeyes gain {extra} more crit chance and +{damage} crit damage.',
  values: () => ({
    chance: DEADEYE.critChance.map(pct),
    extra: DEADEYE.memberChance.map(pct),
    damage: DEADEYE.critDamage.map(pct),
  }),
  mods: ({ level, member }) => {
    const i = level - 1;
    return [
      { stat: 'critChance', add: DEADEYE.critChance[i] + (member ? DEADEYE.memberChance[i] : 0) },
      ...(member ? [{ stat: 'critDamage' as const, add: DEADEYE.critDamage[i] }] : []),
    ];
  },
};
