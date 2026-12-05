import { pct } from '../traits/format';
import type { ItemDef } from './types';

export const HORN_OF_PROSPERITY = {
  attackSpeed: 0.15,
  attackSpeedEnhanced: 0.25,
  // Wheat Spike (unique): each fight its holder survives, +1 gold and +1 stack (the item's counter, kept all game).
  gold: 1,
  perStack: 0.05, // attack speed per stack
};

const H = HORN_OF_PROSPERITY;
const text = (as: number) =>
  `+${pct(as)} attack speed. Wheat Spike (unique): each fight its holder survives, +${H.gold} gold and a stack: ` +
  `+${pct(H.perStack)} attack speed per stack, kept all game.`;

export const hornOfProsperity: ItemDef = {
  id: 'hornofprosperity',
  name: 'Horn of Prosperity',
  icon: '🌾',
  kind: 'offense',
  trait: 'dawnbreaker',
  membersOnly: true,
  maxTier: 1,
  desc: text(H.attackSpeed),
  values: () => ({}),
  mods: () => [{ stat: 'attackSpeed', add: H.attackSpeed }],
  enhanced: { desc: text(H.attackSpeedEnhanced), mods: () => [{ stat: 'attackSpeed', add: H.attackSpeedEnhanced }] },
  counted: (stacks) => (stacks ? [{ stat: 'attackSpeed', add: stacks * H.perStack }] : []),
  wheatSpike: { gold: H.gold },
};
