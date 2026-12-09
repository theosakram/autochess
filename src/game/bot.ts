import { canUseEnhancer } from './enhancer';
import { CELLS, freeCell } from './mount';
import { seasonOf } from './seasons';
import { gloveBlock } from './gloves';
import { interestCapOf } from './powerCards';
import { bloodBlock } from './blood';
import { claimable } from './freya';
import { ritualCopyBlock, ritualOfferBlock } from './ritual';
import { blessBlock } from './twilight';
import { applyAction } from './actions';
import { ALTAR_KEYS, altarStatus, offerBlock } from './altar';
import { feedBlock, nextFeed } from './beast';
import { COMMANDERS, markedUid, markKinds, powersOf, protectedUids } from './commanders';
import { MAX_INTEREST, POWER_TIERS } from './config';
import { ALTAR_REWARD_BY_ID, altarCharges, DEMON_ALTAR_KEYS } from './demonAltar';
import { nextInt } from './rng';
import { equipBlock } from './inventory';
import { isItemCard } from './items';
import { boardCount, heroCapOf, interest, levelUpCost } from './player';
import { orbOptions } from './orb';
import { playerTraitCounts, tileSeating, traitCounts, traitLevel } from './traits';
import type { GameState, Player } from './types';
import { UNIT_BY_ID } from './units';
import { shopPrice } from './shop';
import { normalBot } from './botNormal';

export function runBot(state: GameState, p: Player): void {
  if (p.botLevel === 'normal') return normalBot(state, p);
  easyBot(state, p);
}

// Easy: buy whatever is affordable, field as much as the cap allows,
// take any trait tiles, level up whenever it can still keep max interest.
function easyBot(state: GameState, p: Player): void {
  // Commander and commander card: at random.
  if (!p.commander) {
    const ids = Object.keys(COMMANDERS);
    applyAction(state, p.id, { type: 'pickCommander', commander: ids[nextInt(state, ids.length)] });
  }
  if (p.powerOffer) applyAction(state, p.id, { type: 'pickPower', card: p.powerOffer.cards[0] });
  if (p.factionOrbOffer) applyAction(state, p.id, { type: 'pickFactionOrb', trait: p.factionOrbOffer[0] });
  if (p.cardOffer?.length) applyAction(state, p.id, { type: 'pickCard', card: p.cardOffer[nextInt(state, p.cardOffer.length)] });
  while (p.itemOffer?.length) applyAction(state, p.id, { type: 'pickItem', item: p.itemOffer[nextInt(state, p.itemOffer.length)] });
  placeMarks(state, p);
  playTrove(state, p);
  pickRewards(state, p);
  playJohnnie(state, p);
  playAltars(state, p);
  playBeast(state, p);
  playOdette(state, p);
  playTwilight(state, p);
  playBlood(state, p);
  playHarley(state, p);
  playVal(state, p);
  playDemonAltars(state, p);
  playRitual(state, p);

  for (let i = 0; i < p.shop.length; i++) {
    const id = p.shop[i];
    if (id && (isItemCard(id) || shopPrice(p, i) <= p.gold)) applyAction(state, p.id, { type: 'buy', slot: i });
  }

  for (let i = 0; i < p.bench.length && boardCount(p) < heroCapOf(p); i++) {
    if (!p.bench[i]) continue;
    const to = freeCell(p.board);
    applyAction(state, p.id, { type: 'move', from: { area: 'bench', index: i }, to: { area: 'board', index: to } });
  }

  useOrb(state, p);
  playEssence(state, p);
  playFreya(state, p);

  for (const [from, to] of tileSeating(p.board, p.orb)) {
    applyAction(state, p.id, { type: 'move', from: { area: 'board', index: from }, to: { area: 'board', index: to } });
  }
  playRing(state, p);

  // Hand loose items to fielded units that may hold them, in board order.
  for (const item of p.items.filter((it) => it.holder === null)) {
    const unit = p.board.find((u) => u && !equipBlock(p, item, u));
    if (unit) applyAction(state, p.id, { type: 'equip', item: item.uid, unit: unit.uid });
  }

  // Smallest bank that still earns max interest.
  const keep = interestBank(p);
  for (let cost = levelUpCost(p); cost !== null && p.gold - cost >= keep; cost = levelUpCost(p)) {
    applyAction(state, p.id, { type: 'levelUp' });
  }
}

// Commander marks on the most valuable fielded heroes (highest star, then cost): the umbrella on the best
// melee one (the tank), the dance on the best ranged one (the carry); either falls back to the best overall.
export function placeMarks(state: GameState, p: Player): void {
  const fielded = p.board
    .filter((u) => u !== null && !UNIT_BY_ID[u.defId].piece)
    .sort((a, b) => b!.star - a!.star || UNIT_BY_ID[b!.defId].tier - UNIT_BY_ID[a!.defId].tier);
  if (!fielded.length) return;
  const melee = (u: { defId: string }) => UNIT_BY_ID[u.defId].range <= 1;
  for (const kind of markKinds(p)) {
    if (kind === 'halo' || kind === 'halo2') {
      // Halos: the best heroes not already protected (by the other halo or the automatic one).
      if (markedUid(p, kind) !== null) continue;
      const taken = protectedUids(p);
      const best = fielded.find((u) => !taken.has(u!.uid));
      if (best) applyAction(state, p.id, { type: 'mark', kind, unit: best.uid });
      continue;
    }
    const best = fielded.find((u) => melee(u!) === (kind === 'ward')) ?? fielded[0]!;
    if (markedUid(p, kind) !== best.uid) applyAction(state, p.id, { type: 'mark', kind, unit: best.uid });
  }
}

// Gold to bank for the most interest (Vault Upgrade raises the limit).
export function interestBank(p?: Player): number {
  if (p && powersOf(p).noInterest) return 0; // Lance: nothing to bank for
  const cap = p ? interestCapOf(p) : MAX_INTEREST;
  let gold = 0;
  while (interest(gold, cap) < cap) gold += 10;
  return gold;
}

// Spend an unused orb on whichever fielded unit and trait gains the most: a new breakpoint first,
// then the bigger trait.
export function useOrb(state: GameState, p: Player): void {
  if (p.orbs.length === 0) return;
  const counts = playerTraitCounts(p);
  let best: { unit: number; trait: string; score: number } | null = null;
  for (const u of p.board) {
    if (!u) continue;
    for (const trait of orbOptions(p.orbs[0], u.defId, seasonOf(state))) {
      const n = (counts[trait] ?? 0) + 1;
      const score = (traitLevel(trait, n) - traitLevel(trait, n - 1)) * 100 + n;
      if (!best || score > best.score) best = { unit: u.uid, trait, score };
    }
  }
  if (best) applyAction(state, p.id, { type: 'useOrb', unit: best.unit, trait: best.trait });
}

// Moscow: offer any hero the Shadow Altar asks for (a benched copy first), then put the charge on the dearest
// fielded 1-star hero.
export function playRitual(state: GameState, p: Player): void {
  if (!powersOf(p).ritual) return;
  for (const u of [...p.bench, ...p.board]) if (u && !ritualOfferBlock(p, u)) applyAction(state, p.id, { type: 'ritualOffer', unit: u.uid });
  if (!p.ritual?.charges) return;
  const best = p.board
    .filter((u): u is NonNullable<typeof u> => !!u && u.star === 1 && !ritualCopyBlock(p, u))
    .sort((a, b) => UNIT_BY_ID[b.defId].tier - UNIT_BY_ID[a.defId].tier)[0];
  if (best) applyAction(state, p.id, { type: 'ritualCopy', unit: best.uid });
}

// Harley: spend a Full House charge each turn, before buying (the dearer one first).
export function playHarley(state: GameState, p: Player): void {
  const tier = Object.keys(p.fullHouse ?? {}).map(Number).filter((t) => p.fullHouse![t] > 0).sort((a, b) => b - a)[0];
  if (tier) applyAction(state, p.id, { type: 'fullHouse', tier });
}

// Dracula: every activation banked, discarding the lowest-tier reward left.
export function playDemonAltars(state: GameState, p: Player): void {
  for (const key of DEMON_ALTAR_KEYS) {
    for (let k = 0; k < 3 && altarCharges(state.round, p, key); k++) {
      const rewards = p.demonAltars![key]!.rewards;
      const order = rewards.map((id) => POWER_TIERS.indexOf(ALTAR_REWARD_BY_ID[id].tier));
      applyAction(state, p.id, { type: 'demonAltar', altar: key, discard: order.indexOf(Math.min(...order)) });
    }
  }
}

// Lung: the strongest fielded hero (highest star, then cost; melee first, it duels) into the Dueling Ring, the arena
// tile cleared first (its unit to a free board cell).
export function playRing(state: GameState, p: Player): void {
  const duel = powersOf(p).duel;
  if (!duel) return;
  const move = (from: number, to: number) => applyAction(state, p.id, { type: 'move', from: { area: 'board', index: from }, to: { area: 'board', index: to } });
  if (p.board[duel.arena]) {
    const free = p.board.findIndex((u, i) => !u && i < CELLS && i !== duel.cell && i !== duel.arena);
    if (free < 0) return;
    move(duel.arena, free);
  }
  const rank = (u: { defId: string; star: number }) => (UNIT_BY_ID[u.defId].range <= 1 ? 100 : 0) + u.star * 10 + UNIT_BY_ID[u.defId].tier;
  const best = p.board
    .map((u, i) => ({ u, i }))
    .filter(({ u, i }) => u && !UNIT_BY_ID[u.defId].piece && i !== duel.arena)
    .sort((a, b) => rank(b.u!) - rank(a.u!))[0];
  if (best && best.i !== duel.cell) move(best.i, duel.cell);
}

// Val: Scout by the best fielded hero (highest star, then cost) whenever there's a charge.
export function playVal(state: GameState, p: Player): void {
  if (!p.scoutCharges || !powersOf(p).scout) return;
  const best = p.board
    .filter((u) => u !== null && !UNIT_BY_ID[u.defId].piece)
    .sort((a, b) => b!.star - a!.star || UNIT_BY_ID[b!.defId].tier - UNIT_BY_ID[a!.defId].tier)[0];
  if (best) applyAction(state, p.id, { type: 'scout', unit: best.uid });
}

// Freya: bless the role with the most fielded units (ties: the one blessed already, then table order),
// and claim every reward as soon as it's there.
export function playFreya(state: GameState, p: Player): void {
  const power = powersOf(p).enhance;
  if (!power) return;
  const counts = traitCounts(p.board);
  const ids = Object.keys(power.traits);
  const best = ids.reduce((a, b) => ((counts[b] ?? 0) > (counts[a] ?? 0) ? b : a), p.freya?.trait ?? ids[0]);
  if (best !== p.freya?.trait) applyAction(state, p.id, { type: 'enhance', trait: best });
  for (const level of claimable(p)) applyAction(state, p.id, { type: 'claimEnhance', level });
}

// Reward units on offer (the Necromancer's Plane Wanderer): the one whose traits the owned heroes share most
// (ties: the first offered).
export function pickRewards(state: GameState, p: Player): void {
  for (const [trait, offer] of Object.entries(p.rewardOffer ?? {})) {
    const owned = [...p.board, ...p.bench].filter((u) => u !== null);
    const score = (id: string) => UNIT_BY_ID[id].traits.reduce((n, t) => n + owned.filter((u) => UNIT_BY_ID[u.defId].traits.includes(t)).length, 0);
    const best = offer.reduce((a, b) => (score(b) > score(a) ? b : a));
    applyAction(state, p.id, { type: 'pickReward', trait, unit: best });
  }
}

// Johnson's Den: the Johnnie sharing the most traits with the units already owned (ties: the first).
export function playJohnnie(state: GameState, p: Player): void {
  const offer = p.johnnie?.offer;
  if (!offer?.length) return;
  const owned = [...p.board, ...p.bench].filter((u) => u !== null);
  const score = (id: string) => UNIT_BY_ID[id].traits.reduce((n, t) => n + owned.filter((u) => UNIT_BY_ID[u.defId].traits.includes(t)).length, 0);
  const best = offer.reduce((a, b) => (score(b) > score(a) ? b : a));
  applyAction(state, p.id, { type: 'pickJohnnie', johnnie: best });
}

// Kaela's Trove: cash in at 6+ points, else roll while it's safe-ish (from 5 up a roll may go bust).
// Mirror Devices copy the highest-star fielded unit; Enhancement Charges go on held items.
export function playTrove(state: GameState, p: Player): void {
  // Banked rolls too: open at 6+, roll below 5, until out of rolls (or the Trove is spent).
  for (;;) {
    if (p.trove && p.trove.points >= 6) applyAction(state, p.id, { type: 'openTrove' });
    if (p.trove && p.trove.points >= 5) break;
    if (!applyAction(state, p.id, { type: 'rollDice' }).ok) break;
  }
  while (p.mirrors) {
    const unit = p.board.filter((u) => u !== null).sort((a, b) => b!.star - a!.star)[0];
    if (!unit || !applyAction(state, p.id, { type: 'useMirror', unit: unit.uid }).ok) break;
  }
  // Pacquiao's gloves: on the highest-star hero each fits.
  for (const id of [...(p.gloves ?? [])]) {
    const unit = [...p.board, ...p.bench].filter((u) => u !== null && !gloveBlock(p, id, u.uid)).sort((a, b) => b!.star - a!.star)[0];
    if (unit) applyAction(state, p.id, { type: 'useGlove', glove: id, unit: unit.uid });
  }
  // Minos's Enhancement Charges: on held items first (they work now), then any.
  while (p.enhancers) {
    const it = [...p.items].sort((x, y) => Number(y.holder !== null) - Number(x.holder !== null)).find((i) => canUseEnhancer(p, i.uid));
    if (!it || !applyAction(state, p.id, { type: 'useEnhancer', item: it.uid }).ok) break;
  }
}

// Alice's Blood Pacts: on the best heroes not yet blessed (highest star, then cost; board first).
export function playBlood(state: GameState, p: Player): void {
  while (p.blood?.uses) {
    const unit = [...p.board, ...p.bench]
      .filter((u) => u !== null && !bloodBlock(p, u.uid))
      .sort((a, b) => b!.star - a!.star || UNIT_BY_ID[b!.defId].tier - UNIT_BY_ID[a!.defId].tier)[0];
    if (!unit || !applyAction(state, p.id, { type: 'bloodPact', unit: unit.uid }).ok) break;
  }
}

// Lunox's blessing: on the best fielded hero (highest star, then cost), as soon as there's one.
export function playTwilight(state: GameState, p: Player): void {
  if (!p.twilight || p.twilight.holder !== null) return;
  const unit = [...p.board, ...p.bench]
    .filter((u) => u !== null && !blessBlock(p, u.uid))
    .sort((a, b) => b!.star - a!.star || UNIT_BY_ID[b!.defId].tier - UNIT_BY_ID[a!.defId].tier)[0];
  if (unit) applyAction(state, p.id, { type: 'bless', unit: unit.uid });
}

// Dyroth's altars: every use banked goes on the priciest bench hero it takes (never one off the board).
export function playAltars(state: GameState, p: Player): void {
  for (const key of ALTAR_KEYS) {
    for (let uses = altarStatus(p, key, state.round).uses; uses > 0; uses--) {
      const unit = p.bench
        .filter((u) => u !== null && !offerBlock(u))
        .sort((a, b) => UNIT_BY_ID[b!.defId].tier - UNIT_BY_ID[a!.defId].tier)[0];
      if (!unit || !applyAction(state, p.id, { type: 'offer', altar: key, unit: unit.uid }).ok) break;
    }
  }
}

// Lukas's Sacred Beast: when hungry, it eats the priciest 1-star bench hero (never one off the board).
export function playBeast(state: GameState, p: Player): void {
  if (!powersOf(p).beast || state.round < nextFeed(p)) return;
  const unit = p.bench
    .filter((u) => u !== null && !feedBlock(u))
    .sort((a, b) => UNIT_BY_ID[b!.defId].tier - UNIT_BY_ID[a!.defId].tier)[0];
  if (unit) applyAction(state, p.id, { type: 'feedBeast', unit: unit.uid });
}

// Odette: bless the faction on offer with the most heroes owned (ties: the first offered).
export function playOdette(state: GameState, p: Player): void {
  const offer = p.odette?.trait === null ? p.odette.offer : [];
  if (!offer.length) return;
  const owned = (t: string) => [...p.board, ...p.bench].filter((u) => u && UNIT_BY_ID[u.defId].traits.includes(t)).length;
  const best = offer.reduce((a, b) => (owned(b) > owned(a) ? b : a));
  applyAction(state, p.id, { type: 'pickBlessing', trait: best });
}

// Luo Yi's altar: the best hero sitting on the bench (highest star, then cost), swapped in whenever one beats
// the hero already there. Called after fielding, so it never takes a hero off the board.
export function playEssence(state: GameState, p: Player): void {
  if (!powersOf(p).essence) return;
  const rank = (u: { defId: string; star: number }) => u.star * 10 + UNIT_BY_ID[u.defId].tier;
  const best = p.bench.filter((u) => u !== null && !UNIT_BY_ID[u.defId].piece).sort((a, b) => rank(b!) - rank(a!))[0];
  if (best && (!p.essence?.hero || rank(best) > rank(p.essence.hero))) applyAction(state, p.id, { type: 'essenceIn', unit: best.uid });
}
