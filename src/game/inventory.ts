import { bloodMods } from './blood';
import { enhancedChestOffer } from './demonAltar';
import { coreHolder, essenceMods } from './essence';
import { johnnieMods } from './johnnie';
import { beastMods } from './beast';
import { blessingMods } from './odette';
import { enhanceMods } from './freya';
import { markedUid, powersOf, protectedUids } from './commanders';
import { BASIC_ITEM_OFFER, MAX_ITEMS_PER_UNIT, stageOf } from './config';
import { BASIC_ITEMS, baseItemOf, EQUIPMENT, ITEMS, type EquipmentGroup } from './items';
import { nextInt, shuffle } from './rng';
import { applyMods, type StatKey, type StatMod, type Stats } from './stats';
import { chargeOwned, constellationOf, DISCO_FEVER, discoStarsOf, enhanceOwned, extraOfferingsOf, GLACIAL_CHARGE, offeringShareOf, perksOf, powerMods, ROGUE_MERCENARY, SIGNATURE, TEAMWORK_COUNT, TITAN_UPLINK } from './powerCards';
import { riderCell, spotOf } from './mount';
import { FROST_RIDER, fieldedMistOrbs, isSuperMecha, playerTraitCounts, playerTraits, MECHA_PARTS, mechaLenders, traitLeaders, TRAITS, unitStats, type MechaPart, type TraitLevels } from './traits';
import type { GameState, Item, Player, Unit } from './types';
import { UNIT_BY_ID } from './units';

export const heldBy = (p: Player, unitUid: number) => p.items.filter((i) => i.holder === unitUid);

// Item slots a unit's items take (most take 1; e.g. the Thief Tool takes them all). Also its item count.
export const slotsUsed = (p: Player, unitUid: number) => heldBy(p, unitUid).reduce((n, i) => n + (ITEMS[i.id].slots ?? 1), 0);

export const hasRoom = (p: Player, unitUid: number) => slotsUsed(p, unitUid) < MAX_ITEMS_PER_UNIT;

// Why `unit` can't take `item`, or null if it can.
export function equipBlock(p: Player, item: Item, unit: Unit): string | null {
  const def = ITEMS[item.id];
  if (UNIT_BY_ID[unit.defId].piece) return `The ${UNIT_BY_ID[unit.defId].name} can't hold items`;
  if (def.forbidden && UNIT_BY_ID[unit.defId].traits.includes(def.forbidden)) {
    return `${TRAITS[def.forbidden].name} units can't hold the ${def.name}`;
  }
  if (def.membersOnly && !UNIT_BY_ID[unit.defId].traits.includes(def.trait!)) {
    return `Only ${TRAITS[def.trait!].name} units can hold the ${def.name}`;
  }
  if (item.holder !== unit.uid && slotsUsed(p, unit.uid) + (def.slots ?? 1) > MAX_ITEMS_PER_UNIT) {
    return def.slots && def.slots > 1 ? `The ${def.name} takes all ${def.slots} item slots` : `A unit holds at most ${MAX_ITEMS_PER_UNIT} items`;
  }
  return null;
}

// The tier an item works at given the holder's side's traits, or 0 if its trait is inactive.
export function effectiveTier(item: Item, levels: TraitLevels): number {
  const def = ITEMS[item.id];
  if (!def.trait) return item.tier; // equipment always works
  const level = levels[def.trait] ?? 0;
  if (!level) return 0;
  if (def.tierFromTrait) return Math.min(level, def.maxTier);
  const top = TRAITS[def.trait].items?.topLevel;
  return top !== undefined && level >= top ? def.maxTier : item.tier;
}

// What a unit's items do in a fight: id and working tier of each active one.
export function activeItems(items: Item[], levels: TraitLevels): { id: string; tier: number; uid?: number; count?: number }[] {
  return items.flatMap((it) => {
    const tier = effectiveTier(it, levels);
    // uid and count only for items with a counter (Supreme Blade), so everything else is as before.
    const counter = ITEMS[it.id].counted || ITEMS[it.id].thunderGod;
    return tier ? [{ id: it.id, tier, ...(counter && { uid: it.uid, count: it.count ?? 0 }) }] : [];
  });
}

// Run after anything that changes a player's units: items whose holder is gone go back to
// the inventory, and traits hand out any items the board has earned (random order, no repeats).
export function syncItems(state: GameState, p: Player): void {
  const units = new Set([...p.board, ...p.bench].flatMap((u) => (u ? [u.uid] : [])));
  for (const it of p.items) if (it.holder !== null && !units.has(it.holder)) it.holder = null;

  for (const [id, level] of Object.entries(playerTraits(p))) {
    const rule = TRAITS[id].items;
    if (!rule) continue;
    // Exclusive Offering: more Pyre Offerings (copies of the same item).
    const extra = id === 'cultoffire' ? extraOfferingsOf(p) : 0;
    // An enhanced item counts as its base.
    let missing = rule.grants[level - 1] + extra - p.items.filter((it) => rule.pool.includes(baseItemOf(it.id))).length;
    while (missing-- > 0) {
      const unowned = rule.pool.filter((itemId) => !p.items.some((it) => baseItemOf(it.id) === itemId));
      const left = unowned.length || !extra ? unowned : rule.pool;
      if (left.length === 0) break;
      p.items.push({ uid: state.nextUid++, id: left[nextInt(state, left.length)], tier: 1, holder: null });
    }
    const top = rule.top;
    if (top && level >= top.level && !p.items.some((it) => baseItemOf(it.id) === top.item)) p.items.push({ uid: state.nextUid++, id: top.item, tier: 1, holder: null });
  }
  // Cards that keep items enhanced (Gustiwana Unbound, Manic Slam...): new ones included.
  enhanceOwned(p);
  chargeOwned(p); // Seal Dispel: new Dawnbreaker items included
}

// Puts an offered item into the player's items (unequipped) and closes the offer; the next chest opens.
export function takeOfferedItem(state: GameState, p: Player, itemId: string): void {
  p.items.push({ uid: state.nextUid++, id: itemId, tier: 1, holder: null });
  p.itemOffer = undefined;
  p.offerFrom = undefined;
  openChest(state, p);
  stageItems(state, p);
}

// A monster loot or Equipment Chest offer: one random equipment from each slot, in this order.
export const LOOT_SLOTS: EquipmentGroup[][] = [['physical'], ['magic', 'hybrid'], ['armor']];
export function lootOffer(state: GameState): string[] {
  return LOOT_SLOTS.flatMap((groups) => {
    const pool = EQUIPMENT.filter((id) => groups.includes(ITEMS[id].group!));
    return pool.length ? [pool[nextInt(state, pool.length)]] : [];
  });
}

// Opens the next waiting offer, unless one is already up: the basic item pick first, then monster loot, then an
// Equipment Chest (pick 1 of a physical, a magic or hybrid and an armor equipment).
export function openChest(state: GameState, p: Player): void {
  if (p.itemOffer?.length) return;
  if (p.basicPending) {
    p.basicPending = undefined;
    p.itemOffer = shuffle(state, [...BASIC_ITEMS]).slice(0, BASIC_ITEM_OFFER);
    p.offerFrom = 'basic';
    return;
  }
  if (p.loot) {
    p.loot--;
    p.itemOffer = lootOffer(state);
    p.offerFrom = 'loot';
    return;
  }
  if (p.enhancedChests) {
    p.enhancedChests = p.enhancedChests - 1 || undefined;
    p.itemOffer = enhancedChestOffer(state);
    p.offerFrom = 'enhancedChest';
    return;
  }
  if (!p.chests?.waiting) return;
  p.chests.waiting--;
  p.itemOffer = lootOffer(state); // like loot: a physical, a magic or hybrid, an armor
  p.offerFrom = 'chest';
}

// Items whose tier is the game's stage (see ItemDef.tierByStage) catch up with it.
export function stageItems(state: GameState, p: Player): void {
  for (const it of p.items) {
    const def = ITEMS[it.id];
    if (def.tierByStage) it.tier = Math.min(def.maxTier, stageOf(state.round));
  }
}

// A fielded hero's synergies: its own, any orb's on its type (Magic Orb, Mist orbs, Lunox's blessing), any
// its (active) items give it, and its honorary one.
export function heroTraits(p: Player, u: Unit, items: { id: string }[]): Set<string> {
  const orbs = p.orb ? [p.orb, ...fieldedMistOrbs(p)] : fieldedMistOrbs(p);
  const own = UNIT_BY_ID[u.defId].honorary;
  return new Set([
    ...UNIT_BY_ID[u.defId].traits,
    ...orbs.filter((o) => o.defId === u.defId).map((o) => o.trait),
    ...honoraryTraits(items),
    ...(own ? [own.trait] : []),
  ]);
}

// Traits whose member bonuses these (active) items grant their holder.
export function honoraryTraits(items: { id: string }[]): string[] {
  return items.flatMap((it) => {
    const grant = ITEMS[it.id].grantsMembership;
    return grant ? [grant.trait] : [];
  });
}

// Trait id -> uids of its leaders on this board. Every carried item counts, working or not.
export const fieldLeaders = (p: Player, levels: TraitLevels) =>
  traitLeaders(p.board, levels, (uid) => slotsUsed(p, uid), [...(p.orb ? [p.orb] : []), ...fieldedMistOrbs(p)]);

// The traits a unit leads, by uid.
export function leadsOf(p: Player, levels: TraitLevels, uid: number): string[] {
  const leaders = fieldLeaders(p, levels);
  return Object.keys(leaders).filter((id) => leaders[id].includes(uid));
}

// What an item aura is handing out right now.
export interface AuraGrant {
  to: string; // trait whose units receive it
  stats: StatKey[];
  amount: number; // added to each of `stats` on each receiver
  share: number;
  base: number; // the holder's stat it's a share of
  from: StatKey; // which one that was
  receivers: number;
}

// Fight stats of every fielded unit, keyed by uid: traits and items first, then item auras,
// which read their holder's finished stats. Also returns each aura's grant, keyed by item uid,
// so the UI shows exactly the numbers combat uses.
function resolveField(p: Player, levels: TraitLevels, chosen: Record<string, string>, scale: number) {
  const stats = new Map<number, Stats>();
  const auras = new Map<number, AuraGrant>();
  const leaders = fieldLeaders(p, levels);
  const bonus = p.mistBonus;
  const extra: StatMod[] = bonus
    ? [
        { stat: 'atk', pct: bonus.atk },
        { stat: 'ap', pct: bonus.atk },
        { stat: 'armor', pct: bonus.def },
        { stat: 'mr', pct: bonus.def },
      ]
    : [];
  const blessed = protectedUids(p);
  const protect = powersOf(p).protect;
  const core = coreHolder(p)?.uid;
  const counts = playerTraitCounts(p);
  const disco = discoStarsOf(p); // Disco Fever
  const constellation = constellationOf(p, Object.values(levels).filter((l) => l > 0).length); // Synergy Constellation
  p.board.forEach((u, cell) => {
    if (!u) return;
    const items = activeItems(heldBy(p, u.uid), levels);
    const mine = heroTraits(p, u, items);
    // Member bonuses for every synergy it has: its own, orbs on it, its items' and its honorary one.
    const honorary = [...mine];
    const leads = Object.keys(leaders).filter((id) => leaders[id].includes(u.uid));
    const big = [...mine].filter((t) => (counts[t] ?? 0) >= TEAMWORK_COUNT).length;
    const mods: StatMod[] = [...extra, ...powerMods(p, spotOf(cell), heldBy(p, u.uid).length, big, u.defId)];
    // Rogue Mercenary: its permanent buff.
    if (u.merc) mods.push({ stat: 'damageAmp', add: ROGUE_MERCENARY.damage }, { stat: 'hp', add: ROGUE_MERCENARY.hp });
    if (disco.has(u.uid)) mods.push({ stat: 'atk', pct: DISCO_FEVER.atk }, { stat: 'ap', pct: DISCO_FEVER.atk });
    if (constellation) mods.push({ stat: 'atk', pct: constellation }, { stat: 'ap', pct: constellation });
    // Hero cards: their 3★ hero's permanent buff.
    if (u.signature) mods.push({ stat: 'atk', pct: SIGNATURE.atk }, { stat: 'ap', pct: SIGNATURE.atk }, { stat: 'hp', pct: SIGNATURE.hp });
    // Kagura's card: the dancing hero fights harder.
    const boost = u.uid === markedUid(p, 'boost') ? powersOf(p).boost : undefined;
    if (boost) {
      mods.push(
        { stat: 'atk', pct: boost.hybridAtk },
        { stat: 'ap', pct: boost.hybridAtk },
        { stat: 'lifesteal', add: boost.hybridLifesteal },
        { stat: 'spellLifesteal', add: boost.hybridLifesteal },
      );
    }
    // Fanny: the hero on her steel cable.
    const cable = u.uid === markedUid(p, 'cable') ? powersOf(p).cable : undefined;
    if (cable) mods.push({ stat: 'atk', pct: cable.hybridAtk }, { stat: 'ap', pct: cable.hybridAtk });
    // Titan: the super mecha takes every fielded mecha's part, its own included.
    mods.push(...mechaParts(p, levels, cell).flatMap((m) => m.mods ?? []));
    // Alice: a Blood Pact hero's piled-up copies (and her card).
    mods.push(...bloodMods(p, u));
    // Johnson's card: every Johnnie.
    mods.push(...johnnieMods(p, u));
    // Lukas: what his Sacred Beast has eaten.
    mods.push(...beastMods(p, u));
    // Odette: her blessed faction's heroes.
    mods.push(...blessingMods(p, UNIT_BY_ID[u.defId], honorary, counts));
    // Freya: the blessed role's extra.
    mods.push(...enhanceMods(p, UNIT_BY_ID[u.defId], honorary, levels));
    // Miya: the Ice Arrow hero attacks faster.
    const ice = u.uid === markedUid(p, 'iceArrow') ? powersOf(p).iceArrow : undefined;
    if (ice) mods.push({ stat: 'attackSpeed', add: ice.attackSpeed });
    // Angela: protected heroes hit harder with their skills.
    if (protect && blessed.has(u.uid)) mods.push({ stat: 'skillAmp', add: protect.skillAmp });
    // Lung: the hero in the Dueling Ring is faster; a hero is stronger for each duel it won, wherever it stands.
    const duel = powersOf(p).duel;
    if (duel && cell === duel.cell) mods.push({ stat: 'attackSpeed', add: duel.attackSpeed });
    const won = duel ? Math.min(u.duelWins ?? 0, duel.maxWins) * duel.perWin : 0;
    if (won) mods.push({ stat: 'atk', pct: won }, { stat: 'ap', pct: won });
    // Katarina's card: the Supreme Blade's holder.
    const itemBoost = powersOf(p).itemBoost;
    if (itemBoost && items.some((i) => baseItemOf(i.id) === itemBoost.item)) mods.push(...itemBoost.mods);
    // Luo Yi: the Essence Core's holder.
    if (core === u.uid) mods.push(...essenceMods(p));
    stats.set(u.uid, unitStats(UNIT_BY_ID[u.defId], u.star, { levels, cell, scale, chosen, stacks: p.stacks, items, honorary, leads, extra: mods }));
  });
  // Frost Rider: a riding rider adds a share of its mount's attack and magic attack.
  const inherit = levels.frostrider ? FROST_RIDER.inherit[levels.frostrider - 1] : 0;
  const perks = perksOf(p);
  p.board.forEach((mount, cell) => {
    const r = riderCell(p.board, cell);
    if (!inherit || r < 0) return;
    const [from, rider] = [stats.get(mount!.uid)!, p.board[r]!.uid];
    stats.set(rider, applyMods(stats.get(rider)!, [
      { stat: 'atk', add: Math.round(from.atk * inherit) },
      { stat: 'ap', add: Math.round(from.ap * inherit) },
      { stat: 'hp', add: Math.round(from.hp * FROST_RIDER.hp) },
    ]));
    // Glacial Charge: the riding pair, on top.
    if (perks.has('glacialCharge')) {
      const s = stats.get(rider)!;
      stats.set(rider, applyMods(s, [{ stat: 'damageAmp', add: GLACIAL_CHARGE.damage }, { stat: 'hp', add: Math.round(s.hp * GLACIAL_CHARGE.hp) }]));
    }
  });
  // Titan Uplink: each super mecha gains a share of every other Titan's attack, magic attack and max hp (as they stand before it).
  if (perks.has('titanUplink') && levels.titan) {
    const titans = p.board.flatMap((u, cell) => (u && heroTraits(p, u, activeItems(heldBy(p, u.uid), levels)).has('titan') ? [{ u, cell, s: stats.get(u.uid)! }] : []));
    for (const me of titans) {
      if (!isSuperMecha(levels.titan, me.cell)) continue;
      const others = titans.filter((o) => o !== me);
      const sum = (k: 'atk' | 'ap' | 'hp') => Math.round(others.reduce((n, o) => n + o.s[k], 0) * TITAN_UPLINK);
      stats.set(me.u.uid, applyMods(stats.get(me.u.uid)!, [{ stat: 'atk', add: sum('atk') }, { stat: 'ap', add: sum('ap') }, { stat: 'hp', add: sum('hp') }]));
    }
  }
  for (const holder of p.board) {
    if (!holder) continue;
    for (const it of heldBy(p, holder.uid)) {
      const tier = effectiveTier(it, levels);
      const own = tier ? ITEMS[it.id].aura?.(tier) : undefined;
      if (!own) continue;
      // Exclusive Offering: every Pyre Offering gives its own share.
      const share = baseItemOf(it.id) === 'offering' ? offeringShareOf(p) : null;
      const aura = share === null ? own : { ...own, share };
      const held = stats.get(holder.uid)!;
      const from = aura.from.reduce((best, k) => (held[k] > held[best] ? k : best));
      const base = held[from];
      const amount = Math.round(base * aura.share);
      const receivers = p.board.filter((u) => u && u.uid !== holder.uid && UNIT_BY_ID[u.defId].traits.includes(aura.to)) as Unit[];
      for (const u of receivers) stats.set(u.uid, applyMods(stats.get(u.uid)!, aura.stats.map((stat) => ({ stat, add: amount }))));
      auras.set(it.uid, { to: aura.to, stats: aura.stats, amount, share: aura.share, base, from, receivers: receivers.length });
    }
  }
  return { stats, auras };
}

export const fieldStats = (p: Player, levels: TraitLevels, chosen: Record<string, string> = {}, scale = 1) =>
  resolveField(p, levels, chosen, scale).stats;

export const auraGrants = (p: Player, levels: TraitLevels, chosen: Record<string, string> = {}) =>
  resolveField(p, levels, chosen, 1).auras;

// Titan: the parts the super mecha standing on `cell` gets from every fielded mecha, itself included (none for anyone else).
export function mechaParts(p: Player, levels: TraitLevels, cell: number): MechaPart[] {
  if (!levels.titan) return [];
  const isMember = (defId: string) => p.board.some((b) => b?.defId === defId && heroTraits(p, b, activeItems(heldBy(p, b.uid), levels)).has('titan'));
  return mechaLenders(levels.titan, p.board, cell, isMember).flatMap((id) => (MECHA_PARTS[id] ? [MECHA_PARTS[id]] : []));
}
