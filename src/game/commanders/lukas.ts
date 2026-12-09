import { pct } from '../traits/format';
import type { BeastPower, CommanderDef } from './types';

// Tune with `bun run balance`. The beast's own stats and skill: units.ts (divinebeast) and skills/beastMaul.ts.
export const LUKAS = {
  innate: { every: 3, share: 0.15, gold: [2, 4] } satisfies BeastPower,
  card: { every: 3, share: 0.15, gold: [2, 4], buff: 0.35 } satisfies BeastPower,
  cardGold: 12,
  stars: [4, 10], // exp the beast needs for 2★ and 3★
};

const b = LUKAS.innate;
export const lukas: CommanderDef = {
  id: 'lukas',
  name: 'Lukas',
  icon: '🦁',
  title: 'Keeper of the Sacred Beast',
  desc:
    `Summons a Sacred Beast to fight for you (a 3-gold hero's stats; it takes no slot). Every ${b.every} rounds you can feed it a 1-star hero: ` +
    `it gains ${pct(b.share)} of that hero's attack, magic attack and max HP, you get ${b.gold[0]}-${b.gold[1]}x the hero's cost in gold, ` +
    `and it gains the cost as exp. It reaches 2★ at ${LUKAS.stars[0]} exp and 3★ at ${LUKAS.stars[1]}.`,
  innate: { beast: LUKAS.innate },
  card: {
    name: 'Vanguard Beast',
    icon: '🌟',
    selfDesc: `Gain ${LUKAS.cardGold} gold now. Your Sacred Beast gets +${pct(LUKAS.card.buff)} max HP, attack and magic attack.`,
    self: { beast: LUKAS.card, pickGold: LUKAS.cardGold },
  },
};
