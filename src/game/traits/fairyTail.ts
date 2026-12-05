import { pct } from './format';
import type { TraitDef } from './types';

// Season 8. Per level, index 0 = first breakpoint. Tune with `bun run balance`.
export const FAIRY_TAIL = {
  maxMarks: [2, 4, 6, 6], // kinds of mark per enemy (each hero puts its own kind, once)
  damage: [0.2, 0.4, 0.6, 1], // damage dealt, members
  defense: [10, 25, 40, 100], // armor and magic resist, members
  // Top level: all fight long, ice and fire rain down on every enemy in turn (ice first).
  storm: { every: 1, iceHp: 0.1, freeze: 0.5, fireHp: 0.2 }, // seconds; true damage, share of max hp; seconds
};
const TOP = 4;

export const fairyTail: TraitDef = {
  id: 'fairytail',
  name: 'Fairy Tail',
  kind: 'faction',
  seasons: [8],
  breakpoints: [2, 4, 6, 10],
  desc:
    "Fairy Tail heroes deal +{damage} damage and get +{defense} armor and magic resist. Each one's attacks put its own Fairy Mark on the enemy (once each), up to {marks} marks on an enemy; what a mark does is in its hero's skill. " +
    `At 10, ice and fire rain down on every enemy in turn, every ${FAIRY_TAIL.storm.every}s all fight: ice freezes for ${FAIRY_TAIL.storm.freeze}s ` +
    `and deals ${pct(FAIRY_TAIL.storm.iceHp)} of their max HP as true damage; fire deals ${pct(FAIRY_TAIL.storm.fireHp)} of their max HP as true damage.`,
  values: () => ({ damage: FAIRY_TAIL.damage.map(pct), defense: FAIRY_TAIL.defense.map(String), marks: FAIRY_TAIL.maxMarks.map(String) }),
  marks: (level) => ({ max: FAIRY_TAIL.maxMarks[level - 1] }),
  storm: (level) => (level >= TOP ? FAIRY_TAIL.storm : null),
  mods: ({ level, member }) =>
    member
      ? [
          { stat: 'damageAmp', add: FAIRY_TAIL.damage[level - 1] },
          { stat: 'armor', add: FAIRY_TAIL.defense[level - 1] },
          { stat: 'mr', add: FAIRY_TAIL.defense[level - 1] },
        ]
      : [],
};
