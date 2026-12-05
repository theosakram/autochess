import { pct } from './format';
import type { TraitDef } from './types';

// Season 8 faction: riders and mounts (see mount.ts). Per level, index 0 = first breakpoint.
export const FROST_RIDER = {
  attackSpeed: [0.15, 0.3, 0.45], // every Frost Rider
  inherit: [0.3, 0.6, 0.9], // of its mount's attack and magic attack, added to a riding rider's
  hp: 0.9, // of its mount's HP, added to a riding rider's, at every level
};

export const frostRider: TraitDef = {
  id: 'frostrider',
  name: 'Frost Rider',
  kind: 'faction',
  seasons: [8],
  breakpoints: [2, 4, 6],
  desc:
    'Frost Riders gain {as} attack speed. A rider dropped on the tile right of a mount rides it: the pair fights as the rider ' +
    "(its HP, mana and skill; the mount never casts), adding {inherit} of the mount's attack and magic attack and {hp} of its HP.",
  values: () => ({ as: FROST_RIDER.attackSpeed.map(pct), inherit: FROST_RIDER.inherit.map(pct), hp: FROST_RIDER.inherit.map(() => pct(FROST_RIDER.hp)) }),
  mods: ({ level, member }) => (member ? [{ stat: 'attackSpeed', add: FROST_RIDER.attackSpeed[level - 1] }] : []),
};
