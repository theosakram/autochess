import { BEAST_PIECE, beastOf, beastStar } from './commanders';
import { roundLabel } from './config';
import { pooledOf, slotsOf } from './merge';
import { nextInt } from './rng';
import { baseStats, type StatMod } from './stats';
import type { GameState, Player, Unit } from './types';
import { UNIT_BY_ID } from './units';

// Lukas's Sacred Beast: every `every` rounds it can eat a 1-star hero (see BeastPower). Not banked: a feed
// missed is lost.

// The round the beast can eat next (it can eat now if that's `round` or earlier).
export const nextFeed = (p: Player): number => (p.beast?.fedRound ?? -Infinity) + (beastOf(p)?.every ?? Infinity);

// Why this unit can't be fed to the beast, or null. Only 1-star shop heroes.
export function feedBlock(unit: { defId: string; star: number }): string | null {
  const def = UNIT_BY_ID[unit.defId];
  if (unit.star > 1) return 'Only 1-star heroes can be fed';
  if (def.piece || def.shop === false) return `The ${def.name} can't be fed`;
  return null;
}

// Feeds the unit `uid` to the beast. Returns an error, or null.
export function feedBeast(state: GameState, p: Player, uid: number): string | null {
  const power = beastOf(p);
  if (!power) return 'You have no Sacred Beast';
  if (state.round < nextFeed(p)) return `The Sacred Beast is hungry again on round ${roundLabel(nextFeed(p))}`;
  let found: { slots: (Unit | null)[]; index: number } | null = null;
  for (const area of ['board', 'bench'] as const) {
    const slots = slotsOf(p, area);
    const index = slots.findIndex((u) => u?.uid === uid);
    if (index >= 0) found = { slots, index };
  }
  if (!found) return 'No such unit';
  const unit = found.slots[found.index]!;
  const blocked = feedBlock(unit);
  if (blocked) return blocked;
  const def = UNIT_BY_ID[unit.defId];
  const eaten = baseStats(def, 1);

  found.slots[found.index] = null;
  if (unit.defId in state.pool) state.pool[unit.defId] += pooledOf(unit);
  const gold = def.tier * (power.gold[0] + nextInt(state, power.gold[1] - power.gold[0] + 1));
  p.gold += gold;
  const b = (p.beast ??= { exp: 0, atk: 0, ap: 0, hp: 0 });
  b.exp += def.tier;
  b.atk += Math.round(eaten.atk * power.share);
  b.ap += Math.round(eaten.ap * power.share);
  b.hp += Math.round(eaten.hp * power.share);
  b.fedRound = state.round;
  b.last = { defId: unit.defId, gold };
  const piece = p.board.find((u) => u?.defId === BEAST_PIECE);
  if (piece) piece.star = beastStar(p);
  return null;
}

// What the beast has eaten, plus Lukas's card.
export function beastMods(p: Player, u: Unit): StatMod[] {
  const power = beastOf(p);
  if (!power || u.defId !== BEAST_PIECE) return [];
  const b = p.beast;
  const mods: StatMod[] = b ? [{ stat: 'atk', add: b.atk }, { stat: 'ap', add: b.ap }, { stat: 'hp', add: b.hp }] : [];
  if (power.buff) mods.push({ stat: 'atk', pct: power.buff }, { stat: 'ap', pct: power.buff }, { stat: 'hp', pct: power.buff });
  return mods;
}
