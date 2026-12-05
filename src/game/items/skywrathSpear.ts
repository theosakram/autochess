import { pct } from '../traits/format';
import type { ItemDef } from './types';

export const SKYWRATH_SPEAR = {
  attack: 0.15, // physical and magic attack
  attackEnhanced: 0.25,
  // Thundergod's Spear (unique): once a fight, `delay` seconds in, lightning bolts strike random enemies, each for
  // `flat` + `share` of the holder's higher of attack and magic attack, as true damage. Bolts: `bolts`, +1 for
  // every fight won while the item is owned (its counter).
  delay: 8,
  flat: 300,
  share: 0.15,
  bolts: 5,
};

const S = SKYWRATH_SPEAR;
const text = (atk: number) =>
  `+${pct(atk)} attack and magic attack. Thundergod's Spear (unique): ${S.delay}s into a fight, lightning bolts strike ` +
  `random enemies, each dealing ${S.flat} + ${pct(S.share)} of attack as true damage. ${S.bolts} bolts, +1 for every fight won.`;
const hybrid = (atk: number) => [
  { stat: 'atk' as const, pct: atk },
  { stat: 'ap' as const, pct: atk },
];

export const skywrathSpear: ItemDef = {
  id: 'skywrathspear',
  name: 'Skywrath Spear',
  icon: '⚡',
  kind: 'offense',
  trait: 'dawnbreaker',
  membersOnly: true,
  maxTier: 1,
  desc: text(S.attack),
  values: () => ({}),
  mods: () => hybrid(S.attack),
  enhanced: { desc: text(S.attackEnhanced), mods: () => hybrid(S.attackEnhanced) },
  thunderGod: { delay: S.delay, flat: S.flat, share: S.share, bolts: S.bolts },
};
