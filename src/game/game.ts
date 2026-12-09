import { grantBlood } from './blood';
import { CELLS } from './mount';
import { closeBox, isBoxRound, openBox } from './box';
import { giveGloves } from './gloves';
import { treasureRound } from './treasure';
import { frostRound } from './frost';
import { chargeFullHouses } from './tierShop';
import { payLadder } from './ritual';
import { essenceRound, payEcho, releaseEssence } from './essence';
import { runBot } from './bot';
import { enemyDeaths, killsBy, memberSkills, simulateCombat, type CombatResult } from './combat';
import {
  BASE_DAMAGE,
  BENCH_SIZE,
  BASIC_ITEM_ROUND,
  COMMANDER_CARD_ROUND,
  EQUIPMENT_DROPS,
  WIN_GOLD,
  isEquipmentRound,
  isMonsterRound,
  FREE_UNITS,
  PASSIVE_XP,
  POOL_SIZE,
  SHOP_SIZE,
  START_HP,
  START_LEVEL,
  powerRoundsOf,
  WHEEL_RULES,
  blessingRound,
  POWER_TIERS,
} from './config';
import { copiesOf, mergeUnits, pooledOf } from './merge';
import { openChest, stageItems } from './inventory';
import { cardRolls } from './luckyDice';
import { addXp, burnGold, recordFight, roundIncome, isAlive } from './player';
import { nextInt, shuffle } from './rng';
import { drawUnit, refreshShop, returnShop, rollFreeHero } from './shop';
import { applyAction, claimShopSlot, canClaimToBoard, trimBoard } from './actions';
import { checkRally, payHeirs } from './cyclops';
import { deliverGifts, syncPlayer } from './sync';
import { grantOrbs } from './orb';
import { ageTurrets, cashFortunes, gloriousClaim, checkChestTriggers, freeBuyOf, traitGoldOf, lendArms, returnArms, cycleChests, cycleRefreshes, transmute, hurtExtraOf, offerPowerCards, riseFestivities, roundHealOf } from './powerCards';
import { hurtPlayer, offerCards, powersOf } from './commanders';
import type { Side } from './grid';
import { isItemCard, ITEMS, baseItemOf } from './items';
import { MONSTER_ID, monsterSide } from './monsters';
import { gainStacks, roundStacks, roundStartEffects, rollChosen, rollGrants, type RoundStart } from './traits';
import { UNIT_BY_ID } from './units';
import type { BotLevel, GameState, Player, PowerTier, WheelRule } from './types';
import { UNITS } from './units';
import { CURRENT_SEASON, type Season, unitInSeason } from './seasons';

export interface PlayerSeed {
  id: string;
  name: string;
  isBot: boolean;
  botLevel?: BotLevel;
  commander?: string; // picked for them before the first round (the commander balance harness)
}

export interface Fight {
  home: string;
  away: string;
  // Odd player count: away is a copy of another player's board and takes no damage.
  ghost: boolean;
  result: CombatResult;
  damage: number; // dealt to the loser
  monster?: true; // a monster round: away is MONSTER_ID
  loot?: number; // monster loot picks the home player got from it (they open next round)
}

export function createGame(seed: number, seeds: PlayerSeed[], wheel: WheelRule = 'commander', season: Season = CURRENT_SEASON): GameState {
  // Only the season's heroes get a pool entry: everything that hands out heroes draws from the pool or checks it.
  const pool: Record<string, number> = {};
  for (const u of UNITS) if (u.shop !== false && unitInSeason(u, season)) pool[u.id] = POOL_SIZE[u.tier];

  const state: GameState = {
    round: 0,
    rng: seed | 0,
    nextUid: 1,
    pool,
    season,
    chosen: {},
    players: seeds.map((s) => ({
      ...s,
      hp: START_HP,
      gold: 0,
      level: START_LEVEL,
      xp: 0,
      bench: Array(BENCH_SIZE).fill(null),
      board: Array(2 * CELLS).fill(null), // the cells, then their saddles (see mount.ts)
      shop: Array(SHOP_SIZE).fill(null),
      shopLocked: false,
      place: null,
      stacks: {},
      items: [],
      orbs: [],
      orb: null,
      commander: null,
    })),
  };
  state.chosen = rollChosen(state);
  state.grants = rollGrants(state);
  for (const p of state.players) p.grants = state.grants;
  state.wheel = wheel;
  state.powerTiers = rollPowerTiers(seed, wheel);
  for (const p of state.players) giveStarterUnits(state, p);
  seeds.forEach((s, i) => s.commander && applyAction(state, state.players[i].id, { type: 'pickCommander', commander: s.commander }));
  startRound(state);
  return state;
}

// The wheel's rule for a match, off its own rng stream.
export const rollWheel = (seed: number): WheelRule => WHEEL_RULES[nextInt({ rng: (seed ^ 0x77ee1) | 0 }, WHEEL_RULES.length)];

// The match's power card tiers, one independent even roll per power card round (powerRoundsOf) (all gold on the gold and
// economic wheels; none on I-2 on the commander wheel: that's the commander card; purple or gold on the Blessing wheel's round, purple on the Synergy wheel's). Off its own rng stream so the rest of
// the game rolls exactly as before.
export function rollPowerTiers(seed: number, wheel: WheelRule = 'commander'): (PowerTier | null)[] {
  const rng = { rng: (seed ^ 0x5eed7135) | 0 };
  return powerRoundsOf(wheel).map((r) => {
    if (r === COMMANDER_CARD_ROUND && wheel === 'commander') return null;
    // Blessing wheel: Badges (purple) or Blessings (gold). Synergy wheel: the synergy cards, all purple (the roll still made, so the others roll as before).
    if (r === blessingRound(wheel)) return wheel === 'blessing2' ? (nextInt(rng, 2), 'purple') : nextInt(rng, 2) ? 'gold' : 'purple';
    return wheel === 'gold' || wheel === 'economic' ? 'gold' : POWER_TIERS[nextInt(rng, POWER_TIERS.length)];
  });
}

// Free units on the bench, taken from the shared pool like a purchase. The player fields them.
function giveStarterUnits(state: GameState, p: Player): void {
  const defIds = Array.from({ length: FREE_UNITS }, () => drawUnit(state, p.level)).filter((d) => d !== null);
  defIds.forEach((defId, i) => (p.bench[i] = { uid: state.nextUid++, defId, star: 1 }));
  for (const defId of new Set(defIds)) mergeUnits(p, defId);
}

export function isGameOver(state: GameState): boolean {
  return state.players.filter(isAlive).length <= 1;
}

// What a trait handed a player at round start, for the UI to announce.
export interface RoundBonus {
  playerId: string;
  trait: string;
  gold: number;
  looted: string | null; // unit def id taken from the shop
}

// Preparation phase start. Returns the round-start trait bonuses that were paid out.
export function startRound(state: GameState): RoundBonus[] {
  closeBox(state); // anyone who hasn't picked yet gets the first prize left
  state.round++;
  grantOrbs(state);
  const alive = state.players.filter(isAlive);
  for (const p of alive) {
    // Free buys last one round (Opening Promotion's first; Val's and Harley's are added after this).
    p.freeBuy = freeBuyOf(p) ? 1 : undefined;
    if (state.round > 1) addXp(p, PASSIVE_XP);
    // The end of the round just played pays out (on round 1: stage I's basic reward, the starting gold).
    // Lance: what's left of last round's gold goes into levels first.
    if (state.round > 1) burnGold(p);
    p.gold += roundIncome(p, Math.max(1, state.round - 1), state.round > 1).total;
    // Healing Fountain: the commander heals, up to full.
    p.hp = Math.min(START_HP, p.hp + roundHealOf(p));
    // That paid one round of each Payday owed.
    if (p.payday) p.payday = p.payday.map((d) => ({ ...d, rounds: d.rounds - 1 })).filter((d) => d.rounds > 0);
    // A locked shop keeps what's left in it for this round, then unlocks.
    if (p.shopLocked) p.shopLocked = false;
    else {
      refreshShop(state, p);
      if (state.round > 1) rollFreeHero(state, p); // Guiness: after fights only
    }
    frostRound(state, p); // Aurora: last round's Frost Energy and prizes
    chargeFullHouses(state, p); // Harley: Full House charges due this round
    payLadder(state, p); // Moscow's card: this round's hero
  }
  // The commander card round (commander wheel only): everyone gets an offer to pick from.
  if (state.round === COMMANDER_CARD_ROUND && state.wheel === 'commander') for (const p of alive) if (!p.commanderCard) p.cardOffer = offerCards(state, p);
  // Power card rounds: an offer at the tier this match rolled.
  for (const p of alive) {
    offerPowerCards(state, p);
    transmute(state, p); // Transmutation: a random gold card
    riseFestivities(state, p); // Rising Festivities: a hero bought by level
    cashFortunes(state, p); // Shield of Fortune
    ageTurrets(state, p); // Turret of Guardians
  }
  // The basic item round: a few random basic items, pick one.
  // Behind any item offer still waiting (see openChest).
  if (state.round === BASIC_ITEM_ROUND) for (const p of alive) {
    p.basicPending = true;
    openChest(state, p);
  }
  // Alice: a Blood Pact on its rounds.
  for (const p of alive) grantBlood(state, p);
  // Pacquiao: his gloves due by this round.
  for (const p of alive) giveGloves(state, p);
  // Zhu Yong: his Black Dragon Treasure on its round.
  for (const p of alive) treasureRound(state, p);
  // Kaela's card: its Lucky Dice rolls due this round.
  for (const p of alive) cardRolls(state, p);
  // Cyclical Support's chests due this round.
  for (const p of alive) {
    cycleChests(state, p);
    cycleRefreshes(state, p); // Adequate Stock
    checkChestTriggers(state, p); // Counter Action: hp lost last fight
  }
  // Equipment Chests earned last fight (one at a time; the rest open as each is picked).
  for (const p of alive) openChest(state, p);
  // Units deployed at the start of the round feed counting traits (before bots rearrange).
  for (const p of alive) roundStacks(p);
  const bonuses = alive.flatMap((p) =>
    roundStartEffects(p).map(({ trait, effect }) => ({ playerId: p.id, trait, ...payOut(state, p, effect) })),
  );
  for (const p of alive) stageItems(state, p);
  // Luo Yi: her card's copies, and a Scavenger essence's free hero.
  for (const p of alive) {
    if (p.echo) payEcho(state, p);
    essenceRound(state, p, (rule) => loot(state, p, rule));
  }
  for (const p of alive) syncPlayer(state, p);
  // Heroes still waiting with bench and board both full: a random bench hero is sold for each.
  for (const p of alive) if (p.gifts?.length) {
    deliverGifts(state, p, true);
    syncPlayer(state, p);
  }
  for (const p of alive) {
    if (p.isBot) runBot(state, p);
  }
  return bonuses;
}

function payOut(state: GameState, p: Player, effect: RoundStart): { gold: number; looted: string | null } {
  const gold = effect.gold ?? 0;
  p.gold += gold;
  return { gold, looted: effect.loot ? loot(state, p, effect.loot) : null };
}

// Takes one shop unit for free: the cheapest (ties random) or any at random. Skipped if it can't fit.
function loot(state: GameState, p: Player, rule: 'cheapest' | 'random'): string | null {
  let slots = p.shop.flatMap((id, slot) => (id && !isItemCard(id) ? [slot] : []));
  if (rule === 'cheapest') {
    const min = Math.min(...slots.map((s) => UNIT_BY_ID[p.shop[s]!].tier));
    slots = slots.filter((s) => UNIT_BY_ID[p.shop[s]!].tier === min);
  }
  if (slots.length === 0) return null;
  const slot = slots[nextInt(state, slots.length)];
  const defId = p.shop[slot]!;
  if (!canClaimToBoard(p, defId)) return null;
  claimShopSlot(state, p, slot, true);
  return defId;
}

// Pair everyone up, fight, apply damage, knock out anyone at 0 hp.
export function resolveCombat(state: GameState): Fight[] {
  // Nothing is ever picked for the player: commander card, power card, orb and item offers all wait, with no time
  // limit, until picked (or the game ends).
  for (const p of state.players.filter(isAlive)) {
    trimBoard(state, p); // past the level limit: the weakest to the bench, or sold
    syncPlayer(state, p);
  }
  // Fully Armed: equipment lent for this round's fights only.
  for (const p of state.players.filter(isAlive)) lendArms(state, p);
  const fights = isMonsterRound(state.round) ? monsterRound(state) : playerFights(state);
  for (const p of state.players) returnArms(p);
  // A stage's last fight: the Box round follows (bots pick now; a person on their turn, before the next round).
  if (isBoxRound(state.round)) openBox(state);
  return fights;
}

// Every player fights another (or a ghost of one, for an odd one out).
function playerFights(state: GameState): Fight[] {
  const alive = shuffle(state, state.players.filter(isAlive));
  const fights: Fight[] = [];

  for (let i = 0; i < alive.length; i += 2) {
    const home = alive[i];
    let away = alive[i + 1];
    const ghost = !away;
    if (ghost) {
      if (alive.length < 2) break;
      // home is the last entry, so this picks anyone else.
      away = alive[nextInt(state, alive.length - 1)];
    }
    const result = simulateCombat(state, home, away, { chosen: state.chosen, round: state.round });
    // Vanguard Leader: the loser's own extra is part of it (and of what the results show).
    const loser = result.winner === 1 ? home : result.winner === 0 && !ghost ? away : null;
    const damage = result.winner === null ? 0 : BASE_DAMAGE + result.survivors.reduce((n, f) => n + f.star, 0) + (loser ? hurtExtraOf(loser) : 0);
    if (loser) hurtPlayer(loser, damage);
    recordFight(home, result.winner === 0, WIN_GOLD);
    if (!ghost) recordFight(away, result.winner === 1, WIN_GOLD);
    // Glorious Claim (a draw neither stores nor pays).
    gloriousClaim(home, result.winner === 0, result.winner === 1);
    if (!ghost) gloriousClaim(away, result.winner === 1, result.winner === 0);
    // A ghost is a copy, so its owner gains nothing from the fight.
    const tally = (side: 0 | 1) => (traitId: string) => ({ kills: enemyDeaths(result, side), memberSkills: memberSkills(result, side, traitId) });
    gainStacks(home, result.traits[0], tally(0));
    if (!ghost) gainStacks(away, result.traits[1], tally(1));
    afterFight(home, result, 0);
    if (!ghost) afterFight(away, result, 1);
    fights.push({ home: home.id, away: away.id, ghost, result, damage });
  }

  eliminate(state, alive.length);
  return fights;
}

// What a player gets from a fight of their own: commander gold for the result, and Equipment Chests.
function afterFight(p: Player, result: CombatResult, side: Side): void {
  const gold = powersOf(p).roundGold;
  if (gold && result.winner !== null) p.gold += result.winner === side ? gold.win : gold.loss;
  // The More the Merrier: gold per synergy active in the fight.
  const perTrait = traitGoldOf(p);
  if (perTrait) p.gold += perTrait * Object.values(result.traits[side]).filter((l) => l > 0).length;
  payBounty(p, result, side);
  earnChests(p, result, side);
  countGifts(p, result, side);
  countThunder(p, result, side);
  countDawnStacks(p, result, side);
  countPlunder(p, result, side);
  countDuels(p, result, side);
}

// Lung: each duel won adds to the bonus of the hero that won it (the one in the ring), up to the cap.
export function countDuels(p: Player, result: CombatResult, side: Side): void {
  const duel = powersOf(p).duel;
  const hero = duel ? p.board[duel.cell] : null;
  if (!duel || !hero) return;
  const won = result.events.filter((e) => e.type === 'effect' && e.effect === 'duelWin' && result.fighters.find((f) => f.id === e.by)?.side === side).length;
  if (won) hero.duelWins = Math.min(duel.maxWins, (hero.duelWins ?? 0) + won);
}

// Plunderer's Claw: gold for each enemy its holder hooked (its cost), until the claw's counter reaches the cap.
export function countPlunder(p: Player, result: CombatResult, side: Side): void {
  for (const f of result.fighters) {
    if (f.side !== side) continue;
    const held = f.items.find((i) => ITEMS[i.id].plunder && i.uid !== undefined);
    const claw = held && p.items.find((i) => i.uid === held.uid);
    if (!claw) continue;
    const cap = ITEMS[claw.id].plunder!.goldCap;
    for (const e of result.events) {
      if (e.type !== 'effect' || e.effect !== 'plunder' || e.by !== f.id) continue;
      const prey = result.fighters.find((x) => x.id === e.target);
      const gold = Math.min(prey ? UNIT_BY_ID[prey.defId].tier : 0, cap - (claw.count ?? 0));
      if (gold <= 0) continue;
      claw.count = (claw.count ?? 0) + gold;
      p.gold += gold;
    }
  }
}

// Skywrath Spear: every fight won adds a bolt to each one the player owns (held or not).
export function countThunder(p: Player, result: CombatResult, side: Side): void {
  if (result.winner !== side) return;
  for (const it of p.items) if (ITEMS[it.id].thunderGod) it.count = (it.count ?? 0) + 1;
}

// Horn of Prosperity: a holder still standing at the end earns gold and a stack. Direwolf's Devastator: a holder
// with a kill earns a stack (one a fight).
export function countDawnStacks(p: Player, result: CombatResult, side: Side): void {
  const dead = new Set(result.events.flatMap((e) => (e.type === 'death' ? [e.id] : [])));
  for (const f of result.fighters) {
    if (f.side !== side) continue;
    for (const held of f.items) {
      const def = ITEMS[held.id];
      const it = held.uid !== undefined && p.items.find((i) => i.uid === held.uid);
      if (!it) continue;
      if (def.wheatSpike && !dead.has(f.id)) {
        p.gold += def.wheatSpike.gold;
        it.count = (it.count ?? 0) + 1;
      }
      if (def.spiritGod && killsBy(result, [f.id]) > 0) it.count = (it.count ?? 0) + 1;
    }
  }
}

// Supreme Blade: each Gift execution adds 1 to the holder's blade counter (its damage, kept across fights).
export function countGifts(p: Player, result: CombatResult, side: Side): void {
  for (const f of result.fighters) {
    if (f.side !== side) continue;
    const blade = f.items.find((i) => ITEMS[i.id].gift && i.uid !== undefined);
    if (!blade) continue;
    const n = result.events.filter((e) => e.type === 'effect' && e.effect === 'gift' && e.by === f.id).length;
    const it = p.items.find((i) => i.uid === blade.uid);
    if (n && it) it.count = (it.count ?? 0) + n;
  }
}

// Ruby's card: gold for every Cloak and Scythe whose holder is still standing at the end, up to a limit a game.
export function payBounty(p: Player, result: CombatResult, side: Side): void {
  const rule = powersOf(p).survivorGold;
  if (!rule) return;
  const dead = new Set(result.events.flatMap((e) => (e.type === 'death' ? [e.id] : [])));
  const standing = result.fighters
    .filter((f) => f.side === side && !dead.has(f.id))
    .reduce((n, f) => n + f.items.filter((i) => rule.items.includes(baseItemOf(i.id))).length, 0);
  const paid = p.survivorGold ?? 0;
  const gold = Math.min(rule.gold * standing, rule.max - paid);
  if (gold <= 0) return;
  p.gold += gold;
  p.survivorGold = paid + gold;
}

// Adds the kills of this side's chest item holder, and turns them into chests up to the item's limit.
export function earnChests(p: Player, result: CombatResult, side: Side): void {
  const holders = result.fighters.filter((f) => f.side === side && f.items.some((i) => ITEMS[i.id].chests));
  if (holders.length === 0) return;
  const rule = ITEMS[holders[0].items.find((i) => ITEMS[i.id].chests)!.id].chests!;
  const chests = (p.chests ??= { kills: 0, earned: 0, waiting: 0 });
  chests.kills += killsBy(result, holders.map((f) => f.id));
  while (chests.kills >= rule.kills && chests.earned < rule.max) {
    chests.kills -= rule.kills;
    chests.earned++;
    chests.waiting++;
  }
}

// Everyone fights the round's monsters. Win or lose, each player gets loot picks (equipment rounds); losing still
// costs hp, as in any fight.
function monsterRound(state: GameState): Fight[] {
  const alive = state.players.filter(isAlive);
  const fights = alive.map((p): Fight => {
    const { player: monsters, statMult } = monsterSide(state.round);
    const result = simulateCombat(state, p, monsters, { chosen: state.chosen, statMult: [1, statMult], round: state.round });
    const damage = result.winner === null ? 0 : BASE_DAMAGE + result.survivors.reduce((n, f) => n + f.star, 0) + (result.winner === 1 ? hurtExtraOf(p) : 0);
    if (result.winner === 1) hurtPlayer(p, damage); // Vanguard Leader's extra included
    gainStacks(p, result.traits[0], (traitId: string) => ({ kills: enemyDeaths(result, 0), memberSkills: memberSkills(result, 0, traitId) }));
    afterFight(p, result, 0);
    const loot = isEquipmentRound(state.round) ? EQUIPMENT_DROPS : 0;
    p.loot = (p.loot ?? 0) + loot;
    return { home: p.id, away: MONSTER_ID, ghost: false, result, damage, monster: true, loot };
  });
  eliminate(state, alive.length);
  return fights;
}

function eliminate(state: GameState, aliveBefore: number): void {
  // Same-round knockouts are ranked by how far below zero they fell.
  const out = state.players.filter((p) => p.place === null && p.hp <= 0).sort((a, b) => b.hp - a.hp);
  out.forEach((p, k) => {
    p.place = aliveBefore - out.length + 1 + k;
    p.hp = 0;
  });
  // Cyclops: gold from each knockout (their heroes still on them), then they're released to the pool.
  for (const p of out) payHeirs(state, p);
  for (const p of out) p.finalLineup = structuredClone({ board: p.board, items: p.items, orb: p.orb, mistOrbs: p.mistOrbs, twilight: p.twilight });
  for (const p of out) releaseUnits(state, p);
  const left = state.players.filter(isAlive);
  // Cyclops: the low-hp rally, for anyone still in.
  for (const p of left) checkRally(state, p);
  if (left.length === 1) left[0].place = 1;
}

function releaseUnits(state: GameState, p: Player): void {
  for (const slots of [p.bench, p.board]) {
    slots.forEach((u, i) => {
      if (!u) return;
      if (u.defId in state.pool) state.pool[u.defId] += pooledOf(u);
      slots[i] = null;
    });
  }
  for (const id of p.gifts ?? []) state.pool[id]++;
  p.gifts = [];
  releaseEssence(state, p, copiesOf);
  returnShop(state, p);
}
