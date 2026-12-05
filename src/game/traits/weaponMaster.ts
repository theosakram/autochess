import { pct } from './format';
import type { TraitDef } from './types';

// Per level, index 0 = first breakpoint. Tune with `bun run balance`.
// The team gets hybrid lifesteal; Weapon Masters get twice that plus a big attack boost.
export const WEAPON_MASTER = {
  lifesteal: [0.05, 0.1, 0.15], // hybrid (basic attacks and spells), every ally; Weapon Masters get double
  attack: [0.3, 0.6, 1.2], // attack, Weapon Masters only
};

export const weaponMaster: TraitDef = {
  id: 'weaponmaster',
  name: 'Weapon Master',
  kind: 'role',
  breakpoints: [2, 4, 6],
  desc: 'All allies gain {lifesteal} hybrid lifesteal (basic attacks and spells). Weapon Masters gain double the lifesteal and +{attack} attack.',
  values: () => ({
    lifesteal: WEAPON_MASTER.lifesteal.map(pct),
    attack: WEAPON_MASTER.attack.map(pct),
  }),
  mods: ({ level, member }) => {
    const i = level - 1;
    const steal = WEAPON_MASTER.lifesteal[i] * (member ? 2 : 1);
    return [
      { stat: 'lifesteal', add: steal },
      { stat: 'spellLifesteal', add: steal },
      ...(member ? [{ stat: 'atk' as const, pct: WEAPON_MASTER.attack[i] }] : []),
    ];
  },
};
