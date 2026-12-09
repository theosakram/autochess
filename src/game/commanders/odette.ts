import { pct } from '../traits/format';
import { list, term } from './terms';
import type { BlessingPower, CommanderDef } from './types';

// Tune with `bun run balance`. Index 0 = the blessed faction at 2, then 3, ... 9 (and up).
export const ODETTE = {
  blessing: {
    offer: 2,
    hp: [0.02, 0.04, 0.08, 0.1, 0.12, 0.15, 0.25, 0.45],
    hybridAtk: [0.05, 0.06, 0.1, 0.12, 0.15, 0.2, 0.35, 0.6],
  } satisfies BlessingPower,
  card: { gold: 8, at: 6, tiers: [4, 5] },
};

const b = ODETTE.blessing;
const BLESSING = term('blessing', 'stronger');

export const odette: CommanderDef = {
  id: 'odette',
  name: 'Odette',
  icon: '🦢',
  title: 'Swan of the Blessed Lake',
  desc: `Bless 1 of ${b.offer} factions: it counts +1, and its heroes get ${BLESSING} the more you field.`,
  innate: { blessing: ODETTE.blessing },
  card: {
    name: 'Swan Song',
    icon: '🎀',
    selfDesc: `Gain ${ODETTE.card.gold} gold now. When your blessed faction hits ${ODETTE.card.at}, get a ${ODETTE.card.tiers.join('g and a ')}g hero of it.`,
    self: { pickGold: ODETTE.card.gold, blessingReward: { at: ODETTE.card.at, tiers: ODETTE.card.tiers } },
  },
  terms: {
    blessing: {
      icon: '🦢',
      title: 'Blessing',
      body: list(
        'Picked once, from factions that go up to 10. Odette counts as one of them (not a hero).',
        `Its heroes get max HP / attack and magic attack by the faction's count: ${b.hp.map((hp, i) => `${i + 2}: +${pct(hp)} / +${pct(b.hybridAtk[i])}`).join(', ')} (and up).`,
      ),
    },
  },
};
