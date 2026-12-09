import { draw } from './altar';
import { powersOf } from './commanders';
import { nextInt } from './rng';
import { seasonOf, traitInSeason } from './seasons';
import type { StatMod } from './stats';
import { playerTraitCounts, TRAITS } from './traits';
import type { GameState, Player, Tier, UnitDef } from './types';

// Odette's blessing (see commanders/odette.ts): one faction picked once, counting one more, its heroes stronger.

// Factions that can be blessed: this season's, with a breakpoint at 10.
export const blessable = (state: GameState): string[] =>
  Object.values(TRAITS)
    .filter((t) => t.kind === 'faction' && t.breakpoints.includes(10) && traitInSeason(t, seasonOf(state)))
    .map((t) => t.id);

// Rolls the offer the first time the power works for the player, and pays the card's heroes once the
// blessed faction gets there. Run on every sync.
export function syncOdette(state: GameState, p: Player): void {
  const pw = powersOf(p);
  if (!pw.blessing) return;
  if (!p.odette) {
    const left = blessable(state);
    const offer = Array.from({ length: Math.min(pw.blessing.offer, left.length) }, () => left.splice(nextInt(state, left.length), 1)[0]);
    p.odette = { offer, trait: null };
  }
  const trait = p.odette.trait;
  const reward = pw.blessingReward;
  if (!trait || !reward || p.odette.rewarded || (playerTraitCounts(p)[trait] ?? 0) < reward.at) return;
  p.odette.rewarded = true;
  // From the pool; a cost with none of the faction left gives any hero of that cost (as Dyroth's altar does).
  for (const tier of reward.tiers) {
    const id = draw(state, tier as Tier, trait);
    if (id) (p.gifts ??= []).push(id);
  }
}

// Blesses one of the factions on offer, once. Returns why it can't, or null.
export function pickBlessing(p: Player, trait: string): string | null {
  if (!powersOf(p).blessing || !p.odette) return 'You have no blessing to give';
  if (p.odette.trait) return 'Already blessed';
  if (!p.odette.offer.includes(trait)) return "That faction isn't on offer";
  p.odette = { offer: [], trait };
  return null;
}

// The blessing's hp and hybrid attack for one of the blessed faction's heroes (its own trait or one lent to it).
export function blessingMods(p: Player, def: UnitDef, honorary: string[], counts: Record<string, number>): StatMod[] {
  const power = powersOf(p).blessing;
  const trait = p.odette?.trait;
  if (!power || !trait || (!def.traits.includes(trait) && !honorary.includes(trait))) return [];
  const n = counts[trait] ?? 0;
  if (n < 2) return [];
  const i = Math.min(n - 2, power.hp.length - 1);
  return [
    { stat: 'hp', pct: power.hp[i] },
    { stat: 'atk', pct: power.hybridAtk[i] },
    { stat: 'ap', pct: power.hybridAtk[i] },
  ];
}
