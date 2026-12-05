import { pct } from './format';
import type { TraitDef } from './types';

// Season 8's faction, in Storyweaver's place. Per level, index 0 = first breakpoint. Tune with `bun run balance`.
export const DRAGONSLAYER = {
  atk: [0.1, 0.15, 0.25], // attack and magic attack, members
  shield: [0.05, 0.1, 0.15], // of each member's max hp, per member kill, stacking
  spree: [0.05, 0.1, 0.15], // of each member's starting attack and magic attack, per member kill, stacking
  randomTiers: [1, 5], // each match, one random hero of each of these costs is a Dragonslayer too
};

export const dragonslayer: TraitDef = {
  id: 'dragonslayer',
  name: 'Dragonslayer',
  kind: 'faction',
  seasons: [8],
  breakpoints: [2, 4, 6],
  desc:
    'Dragonslayers gain +{atk} attack and magic attack. Whenever a Dragonslayer kills an enemy, every Dragonslayer ally gains ' +
    'a shield of {shield} of its max HP and +{spree} attack and magic attack for the rest of the fight (both stack). ' +
    `Each match, one random ${DRAGONSLAYER.randomTiers.join('-gold and one random ')}-gold hero are Dragonslayers too.`,
  values: () => ({ atk: DRAGONSLAYER.atk.map(pct), shield: DRAGONSLAYER.shield.map(pct), spree: DRAGONSLAYER.spree.map(pct) }),
  randomMembers: DRAGONSLAYER.randomTiers,
  onMemberKill: (level) => ({ shield: DRAGONSLAYER.shield[level - 1], atk: DRAGONSLAYER.spree[level - 1] }),
  mods: ({ level, member }) =>
    member
      ? [
          { stat: 'atk', pct: DRAGONSLAYER.atk[level - 1] },
          { stat: 'ap', pct: DRAGONSLAYER.atk[level - 1] },
        ]
      : [],
};
