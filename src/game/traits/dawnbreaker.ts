import type { TraitDef } from './types';

// Season 8 faction. Per level, index 0 = first breakpoint.
export const DAWNBREAKER = {
  items: {
    pool: ['skywrathspear', 'hornofprosperity', 'direwolfsdevastator'],
    grants: [1, 2, 3, 3], // items owned per level, handed out in random order (like Gustiwana's)
    top: { level: 4, item: 'supremecrown' }, // at 10, Supreme Crown as well
    shopChance: 0, // no tiers to upgrade
    maxShopTier: 1,
  },
};

export const dawnbreaker: TraitDef = {
  id: 'dawnbreaker',
  name: 'Dawnbreaker',
  kind: 'faction',
  seasons: [8],
  breakpoints: [2, 4, 6, 10],
  desc: 'Gain {items} exclusive Dawnbreaker items (random order). At 10, also the Supreme Crown.',
  values: () => ({ items: DAWNBREAKER.items.grants.map(String) }),
  mods: () => [],
  items: DAWNBREAKER.items,
};
