import { pct } from '../traits/format';
import type { ItemDef } from './types';

export const DIREWOLFS_DEVASTATOR = {
  attack: 0.25, // physical and magic attack
  attackEnhanced: 0.35,
  hp: 0.1, // max hp
  hpEnhanced: 0.25,
  // Giant Spirit God (unique): each fight its holder kills at least one enemy, +1 stack (the item's counter, kept
  // all game; one a fight however many it kills).
  perStack: 0.05, // damage dealt per stack
};

const D = DIREWOLFS_DEVASTATOR;
const text = (atk: number, hp: number) =>
  `+${pct(atk)} attack and magic attack, +${pct(hp)} max HP. Giant Spirit God (unique): each fight its holder gets a kill, ` +
  `a stack (one a fight): +${pct(D.perStack)} damage per stack, kept all game.`;
const mods = (atk: number, hp: number) => [
  { stat: 'atk' as const, pct: atk },
  { stat: 'ap' as const, pct: atk },
  { stat: 'hp' as const, pct: hp },
];

export const direwolfsDevastator: ItemDef = {
  id: 'direwolfsdevastator',
  name: "Direwolf's Devastator",
  icon: '🐺',
  kind: 'offense',
  trait: 'dawnbreaker',
  membersOnly: true,
  maxTier: 1,
  desc: text(D.attack, D.hp),
  values: () => ({}),
  mods: () => mods(D.attack, D.hp),
  enhanced: { desc: text(D.attackEnhanced, D.hpEnhanced), mods: () => mods(D.attackEnhanced, D.hpEnhanced) },
  counted: (stacks) => (stacks ? [{ stat: 'damageAmp', add: stacks * D.perStack }] : []),
  spiritGod: true,
};
