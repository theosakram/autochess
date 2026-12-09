import { describe, expect, test } from 'bun:test';
import { formation } from './formation';
import { applyAction, trimBoard, type Action } from './actions';
import { BASE_REWARD, BENCH_SIZE, COMMANDER_CARD_ROUND, EARLY_POWER_ROUNDS, HERO_GIFT_COSTS, POWER_CARD_ROUNDS, BOARD_COLS, BOARD_ROWS, FREE_UNITS, MAX_LEVEL, POOL_SIZE, REROLL_COST, SHOP_ODDS, START_LEVEL } from './config';
import { boardCount, heroCapOf, interest, levelUpCost, roundIncome } from './player';
import { runBot } from './bot';
import { ECONOMIC_CARDS, POWER_CARDS, SYNERGY_CARDS } from './powerCards';
import { createGame, resolveCombat, rollPowerTiers, rollWheel, startRound } from './game';
import { copiesOf } from './merge';
import { DRAGON_ALTAR, SCAVENGER } from './traits';
import { nextInt } from './rng';
import { isItemCard } from './items';
import { returnShop } from './shop';
import type { GameState } from './types';
import { UNIT_BY_ID, UNITS } from './units';
import { CURRENT_SEASON, unitInSeason } from './seasons';

const SEEDS = [
  { id: 'you', name: 'You', isBot: false },
  { id: 'bot1', name: 'Bot 1', isBot: true },
  { id: 'bot2', name: 'Bot 2', isBot: true },
];

// Most tests want an empty start, so starter units go back to the pool.
function newGame(seed = 42, keepStarters = false): GameState {
  const state = createGame(seed, SEEDS);
  if (!keepStarters) {
    for (const p of state.players) {
      for (const slots of [p.bench, p.board]) {
        slots.forEach((u, i) => {
          // Commander pieces never came from the pool.
          if (u && u.defId in state.pool) state.pool[u.defId] += copiesOf(u);
          slots[i] = null;
        });
      }
    }
  }
  return state;
}

function you(state: GameState) {
  return state.players[0];
}

// Every copy is always somewhere: pool, a shop, a bench or a board.
function totalCopies(state: GameState): number {
  let n = Object.values(state.pool).reduce((a, b) => a + b, 0);
  for (const p of state.players) {
    // Upgrade cards aren't units, so they hold no copies.
    n += p.shop.filter((id) => id && !isItemCard(id)).length;
    // Units with no pool (Plane Wanderers, raised by the grave) were never copies of anything.
    for (const u of [...p.bench, ...p.board]) if (u && u.defId in state.pool) n += copiesOf(u);
    n += p.gifts?.length ?? 0;
    // A hero on Luo Yi's Essence Altar is off the board and bench, but still a copy.
    if (p.essence?.hero && p.essence.hero.defId in state.pool) n += copiesOf(p.essence.hero);
  }
  return n;
}

// Units that are only handed out (shop: false) have no pool.
const POOL_TOTAL = UNITS.filter((u) => u.shop !== false && unitInSeason(u, CURRENT_SEASON)).reduce((n, u) => n + POOL_SIZE[u.tier], 0);

describe('game setup', () => {
  test('same seed gives same game', () => {
    expect(JSON.stringify(newGame(7))).toBe(JSON.stringify(newGame(7)));
  });

  test('players start at level 3 with free units on the bench, taken from the pool', () => {
    const state = newGame(42, true);
    const p = you(state);
    expect(p.level).toBe(START_LEVEL);
    expect(p.gold).toBe(BASE_REWARD[0]);
    expect(p.board.every((u) => u === null)).toBe(true);
    const starters = p.bench.filter((u) => u !== null);
    expect(starters.reduce((n, u) => n + copiesOf(u), 0)).toBe(FREE_UNITS);
    // Drawn at level-3 odds, which top out at 3-gold.
    expect(starters.every((u) => SHOP_ODDS[START_LEVEL - 1][UNIT_BY_ID[u.defId].tier - 1] > 0)).toBe(true);
    expect(totalCopies(state)).toBe(POOL_TOTAL);
  });

  test('bots field their free units', () => {
    const bot = newGame(42, true).players[1];
    expect(boardCount(bot)).toBe(START_LEVEL);
  });
});

describe('shop', () => {
  test('reroll costs gold and replaces the shop', () => {
    const state = newGame();
    const p = you(state);
    p.gold = 10;
    expect(applyAction(state, p.id, { type: 'reroll' })).toEqual({ ok: true });
    expect(p.gold).toBe(10 - REROLL_COST);
    expect(p.shop.filter(Boolean).length).toBe(5);
  });

  test('reroll fails without gold', () => {
    const state = newGame();
    const p = you(state);
    p.gold = 1;
    expect(applyAction(state, p.id, { type: 'reroll' }).ok).toBe(false);
    expect(p.gold).toBe(1);
  });

  test('buy moves unit to bench and charges its tier', () => {
    const state = newGame();
    const p = you(state);
    const defId = p.shop[0]!;
    const gold = p.gold;
    expect(applyAction(state, p.id, { type: 'buy', slot: 0 }).ok).toBe(true);
    expect(p.shop[0]).toBeNull();
    expect(p.bench[0]?.defId).toBe(defId);
    expect(p.gold).toBe(gold - UNIT_BY_ID[defId].tier);
    expect(applyAction(state, p.id, { type: 'buy', slot: 0 }).ok).toBe(false);
  });

  test('full bench: a bought hero goes to the board; fails only with the board full too, keeping a free buy', () => {
    const state = newGame();
    const p = you(state);
    p.gold = 100;
    p.board.fill(null);
    for (let i = 0; i < BENCH_SIZE; i++) p.bench[i] = { uid: 1000 + i, defId: 'footman', star: 1 };
    p.shop[0] = 'archer';
    expect(applyAction(state, p.id, { type: 'buy', slot: 0 }).ok).toBe(true);
    expect(p.board.some((u) => u?.defId === 'archer')).toBe(true);

    p.board.forEach((_, i) => (p.board[i] ??= { uid: 2000 + i, defId: 'imp', star: 1 }));
    p.shop[1] = 'natalie';
    p.freeBuy = 1;
    expect(applyAction(state, p.id, { type: 'buy', slot: 1 })).toEqual({ ok: false, error: 'No room on the bench or board' });
    expect(p.freeBuy).toBe(1);
    expect(p.shop[1]).toBe('natalie');
  });

  test('sell refunds gold and returns the copy to the pool', () => {
    const state = newGame();
    const p = you(state);
    applyAction(state, p.id, { type: 'buy', slot: 0 });
    const defId = p.bench[0]!.defId;
    const pool = state.pool[defId];
    const gold = p.gold;
    expect(applyAction(state, p.id, { type: 'sell', from: { area: 'bench', index: 0 } }).ok).toBe(true);
    expect(p.bench[0]).toBeNull();
    expect(state.pool[defId]).toBe(pool + 1);
    expect(p.gold).toBe(gold + UNIT_BY_ID[defId].tier);
  });
});

describe('board', () => {
  test('the board may go past the level limit; the fight start trims it', () => {
    const state = newGame();
    const p = you(state);
    p.level = 1;
    p.board.fill(null);
    p.bench.fill(null);
    p.bench[0] = { uid: 900, defId: 'footman', star: 1 };
    p.bench[1] = { uid: 901, defId: 'archer', star: 1 };
    const move = (i: number, to: number): Action => ({
      type: 'move',
      from: { area: 'bench', index: i },
      to: { area: 'board', index: to },
    });
    expect(applyAction(state, p.id, move(0, 0)).ok).toBe(true);
    expect(applyAction(state, p.id, move(1, 1)).ok).toBe(true);
    expect(boardCount(p)).toBe(2);
    trimBoard(state, p);
    expect(boardCount(p)).toBe(1);
    expect(p.bench.filter(Boolean)).toHaveLength(1);
  });

  test('trimming: the weakest (lowest star, then cheapest) to the bench; a full bench sells a random bench hero for room', () => {
    const state = newGame();
    const p = you(state);
    p.level = 2;
    p.board.fill(null);
    p.bench.fill(null);
    p.board[0] = { uid: 900, defId: 'archer', star: 2 };
    p.board[1] = { uid: 901, defId: 'footman', star: 1 }; // 1 cost
    p.board[2] = { uid: 902, defId: 'natalie', star: 1 }; // 2 cost
    trimBoard(state, p);
    expect(p.bench.find(Boolean)?.uid).toBe(901);
    expect(p.board.some((u) => u?.uid === 900)).toBe(true);

    // Bench full: a random bench hero is sold (copies back to the pool) and the board unit takes its slot.
    p.level = 1;
    for (let i = 0; i < p.bench.length; i++) p.bench[i] ??= { uid: 950 + i, defId: 'archer', star: 2 };
    const left = p.board.find((u) => u && u.uid !== 900)!;
    const gold = p.gold;
    const before = p.bench.map((u) => u!);
    trimBoard(state, p);
    expect(boardCount(p)).toBe(1);
    expect(p.bench.some((u) => u?.uid === left.uid)).toBe(true);
    expect(p.bench.every(Boolean)).toBe(true);
    const sold = before.filter((u) => !p.bench.includes(u));
    expect(sold).toHaveLength(1);
    expect(p.gold).toBe(gold + UNIT_BY_ID[sold[0].defId].tier * copiesOf(sold[0]));
  });

  test('rejects out-of-range locations', () => {
    const state = newGame();
    const p = you(state);
    p.bench[0] = { uid: 900, defId: 'footman', star: 1 };
    const bad: Action = { type: 'move', from: { area: 'bench', index: 0 }, to: { area: 'board', index: BOARD_COLS * BOARD_ROWS } };
    expect(applyAction(state, p.id, bad).ok).toBe(false);
  });
});

describe('merge', () => {
  // Stock the shop with one unit and enough gold to buy it repeatedly.
  function buyCopies(state: GameState, defId: string, n: number) {
    const p = you(state);
    for (let i = 0; i < n; i++) {
      p.gold = 100;
      state.pool[defId]--;
      p.shop[0] = defId;
      expect(applyAction(state, p.id, { type: 'buy', slot: 0 }).ok).toBe(true);
    }
  }

  const units = (state: GameState) => [...you(state).bench, ...you(state).board].filter((u) => u !== null);

  test('three 1★ become one 2★', () => {
    const state = newGame();
    buyCopies(state, 'footman', 3);
    expect(units(state).map((u) => u.star)).toEqual([2]);
  });

  test('nine 1★ cascade into one 3★', () => {
    const state = newGame();
    buyCopies(state, 'footman', 9);
    expect(units(state).map((u) => u.star)).toEqual([3]);
  });

  test('different units do not merge', () => {
    const state = newGame();
    buyCopies(state, 'footman', 2);
    buyCopies(state, 'archer', 1);
    expect(units(state).length).toBe(3);
  });

  test('merge keeps the unit on the board', () => {
    const state = newGame();
    const p = you(state);
    buyCopies(state, 'footman', 1);
    applyAction(state, p.id, { type: 'move', from: { area: 'bench', index: 0 }, to: { area: 'board', index: 5 } });
    buyCopies(state, 'footman', 2);
    expect(p.board[5]?.star).toBe(2);
    expect(p.bench.every((u) => u === null)).toBe(true);
  });

  test('full bench still allows a buy that completes a merge', () => {
    const state = newGame();
    const p = you(state);
    const filler = ['footman', 'footman', 'archer', 'imp', 'phove', 'eudora', 'knight', 'dyroth'];
    filler.forEach((defId, i) => (p.bench[i] = { uid: 1000 + i, defId, star: 1 }));
    buyCopies(state, 'footman', 1);
    expect(p.bench.filter((u) => u?.defId === 'footman').map((u) => u!.star)).toEqual([2]);
    expect(p.bench.filter((u) => u === null).length).toBe(1);

    p.shop[0] = 'archer';
    expect(applyAction(state, p.id, { type: 'buy', slot: 0 }).ok).toBe(true); // took the freed slot
    p.shop[1] = 'imp';
    expect(applyAction(state, p.id, { type: 'buy', slot: 1 }).ok).toBe(true); // no merge, no bench: to the board
    expect(p.board.some((u) => u?.defId === 'imp')).toBe(true);
  });
});

describe('invariants', () => {
  test('unit copies are conserved across random play', () => {
    const state = newGame(123);
    const fuzz = { rng: 99 };
    const loc = () => {
      const area = nextInt(fuzz, 2) ? 'bench' : 'board';
      return { area, index: nextInt(fuzz, area === 'bench' ? BENCH_SIZE : BOARD_COLS * BOARD_ROWS) } as const;
    };
    for (let i = 0; i < 2000; i++) {
      const p = state.players[nextInt(fuzz, state.players.length)];
      p.gold += nextInt(fuzz, 3);
      const actions: Action[] = [
        { type: 'reroll' },
        { type: 'levelUp' },
        { type: 'buy', slot: nextInt(fuzz, 5) },
        { type: 'sell', from: loc() },
        { type: 'move', from: loc(), to: loc() },
      ];
      applyAction(state, p.id, actions[nextInt(fuzz, actions.length)]);
      if (i % 50 === 0) {
        resolveCombat(state);
        // Trimmed to the limit for the fight. Free-slot units (Plane Wanderers) don't count toward it.
        for (const pl of state.players) expect(boardCount(pl)).toBeLessThanOrEqual(heroCapOf(pl));
        startRound(state);
      }
    }
    expect(totalCopies(state)).toBe(POOL_TOTAL);
    expect(Object.values(state.pool).every((n) => n >= 0)).toBe(true);
  });
});

describe('bots', () => {
  test('bots seat Dragon Altar units on altar tiles', () => {
    const state = createGame(1, [{ id: 'bot', name: 'Bot', isBot: true }]);
    const p = state.players[0];
    p.board.fill(null);
    p.bench.fill(null);
    p.shop.fill(null);
    p.level = 5;
    p.gold = 0;
    // Neutral units sit on the altar cells, Dragon Altar units elsewhere.
    const tiles = DRAGON_ALTAR.tiles[0];
    p.board[tiles[0]] = { uid: 1, defId: 'footman', star: 1 };
    p.board[tiles[1]] = { uid: 2, defId: 'archer', star: 1 };
    p.board[1] = { uid: 3, defId: 'siyunyin', star: 1 };
    p.board[5] = { uid: 4, defId: 'yang', star: 1 };
    p.board[8] = { uid: 5, defId: 'imp', star: 1 };
    runBot(state, p);
    const onAltar = tiles.map((t) => p.board[t]?.defId);
    expect(onAltar).toContain('siyunyin');
    expect(onAltar).toContain('yang');
    expect(onAltar.filter(Boolean).length).toBe(4);
  });
});

describe('scavenger', () => {
  // Empty start with these units fielded; the next startRound pays out.
  function setup(units: string[]) {
    const state = newGame();
    const p = you(state);
    units.forEach((defId, i) => (p.board[i] = { uid: 500 + i, defId, star: 1 }));
    return { state, p };
  }

  test('level 2 takes the cheapest shop unit for free, after the refresh', () => {
    const { state, p } = setup(['phove', 'angela']);
    const bonuses = startRound(state);
    const mine = bonuses.find((b) => b.playerId === p.id)!;
    expect(mine.trait).toBe('scavenger');
    expect(mine.gold).toBe(SCAVENGER.gold[0]);
    // The looted unit was the cheapest left in the refreshed shop and is now on the bench.
    const looted = mine.looted!;
    const cheapestLeft = Math.min(...p.shop.flatMap((id) => (id ? [UNIT_BY_ID[id].tier] : [99])));
    expect(UNIT_BY_ID[looted].tier).toBeLessThanOrEqual(cheapestLeft);
    expect(p.bench.some((u) => u?.defId === looted)).toBe(true);
    expect(p.shop.filter(Boolean)).toHaveLength(4);
    expect(totalCopies(state)).toBe(POOL_TOTAL + 2); // the two hand-placed Scavengers aren't from the pool
  });

  test('level 3 also pays 2 gold', () => {
    const { state, p } = setup(['phove', 'angela', 'sora']);
    const gold = p.gold;
    const income = roundIncome(p, state.round).total;
    const mine = startRound(state).find((b) => b.playerId === p.id)!;
    expect(mine.gold).toBe(SCAVENGER.gold[1]);
    expect(mine.looted).not.toBeNull();
    // +2 on top of the round's income
    expect(p.gold).toBe(gold + income + SCAVENGER.gold[1]);
  });

  test('a full bench sends the loot to the board', () => {
    const { state, p } = setup(['phove', 'angela']);
    p.bench.fill(null).forEach((_, i) => (p.bench[i] = { uid: 600 + i, defId: 'titan', star: 1 }));
    const mine = startRound(state).find((b) => b.playerId === p.id)!;
    expect(mine.looted).not.toBeNull();
    expect(p.board.some((u) => u?.defId === mine.looted)).toBe(true);
  });

  test('round start: a waiting hero with bench and board full sells a random bench hero for its slot', () => {
    const state = newGame();
    const p = you(state);
    p.board.fill(null).forEach((_, i) => (p.board[i] = { uid: 3000 + i, defId: 'imp', star: 1 }));
    p.bench.fill(null).forEach((_, i) => (p.bench[i] = { uid: 4000 + i, defId: 'footman', star: 1 }));
    state.pool.archer--;
    p.gifts = ['archer'];
    applyAction(state, p.id, { type: 'reroll' }); // any sync: no room, it keeps waiting
    expect(p.gifts).toEqual(['archer']);
    startRound(state);
    expect(p.gifts).toEqual([]);
    expect([...p.bench, ...p.board].some((u) => u?.defId === 'archer')).toBe(true);
  });

  test('no Scavenger active, no payout', () => {
    const state = newGame();
    expect(startRound(state).filter((b) => b.playerId === you(state).id)).toHaveLength(0);
  });
});

describe('economy', () => {
  test('shop odds cover every level and each row sums to 100', () => {
    expect(SHOP_ODDS).toHaveLength(MAX_LEVEL);
    for (const row of SHOP_ODDS) expect(row.reduce((a, b) => a + b, 0)).toBe(100);
  });

  test('interest is +2 per 10 gold, capped at +4', () => {
    expect([0, 9, 10, 19, 20, 35, 99].map((g) => interest(g))).toEqual([0, 0, 2, 2, 4, 4, 4]);
  });

  test('level up buys exactly the missing xp, in one click', () => {
    const state = newGame();
    const p = you(state);
    p.xp = 1;
    const cost = levelUpCost(p)!;
    const level = p.level;
    p.gold = cost - 1;
    expect(applyAction(state, p.id, { type: 'levelUp' })).toEqual({ ok: false, error: `Need ${cost} gold to level up` });
    p.gold = cost;
    expect(applyAction(state, p.id, { type: 'levelUp' }).ok).toBe(true);
    expect([p.level, p.xp, p.gold]).toEqual([level + 1, 0, 0]);
  });

  test('no level up past max level', () => {
    const state = newGame();
    const p = you(state);
    p.level = MAX_LEVEL;
    p.gold = 999;
    expect(levelUpCost(p)).toBeNull();
    expect(applyAction(state, p.id, { type: 'levelUp' }).ok).toBe(false);
  });
});

describe('shop lock', () => {
  test('a locked shop skips one refresh, keeps its gaps, then unlocks', () => {
    const state = newGame();
    const p = you(state);
    returnShop(state, p); // hand-built shop below, so the old one goes back to the pool first
    p.shop = ['alice', null, null, null, null];
    state.pool.alice--;
    expect(applyAction(state, p.id, { type: 'toggleLock' }).ok).toBe(true);
    startRound(state);
    expect(p.shop).toEqual(['alice', null, null, null, null]);
    expect(p.shopLocked).toBe(false);
    startRound(state);
    expect(p.shop.filter(Boolean)).toHaveLength(5);
    expect(totalCopies(state)).toBe(POOL_TOTAL);
  });

  test('Scavenger loots from the kept shop: lock a lone 5-cost and get it next round', () => {
    const state = newGame();
    const p = you(state);
    p.board[0] = { uid: 700, defId: 'phove', star: 1 };
    p.board[1] = { uid: 701, defId: 'angela', star: 1 };
    returnShop(state, p);
    p.shop = [null, null, 'titan', null, null];
    state.pool.titan--;
    applyAction(state, p.id, { type: 'toggleLock' });
    const mine = startRound(state).find((b) => b.playerId === p.id)!;
    expect(mine.looted).toBe('titan');
    expect(p.bench.some((u) => u?.defId === 'titan')).toBe(true);
    expect(p.shop.every((id) => id === null)).toBe(true);
  });

  test('reroll still works while locked, and the lock stays', () => {
    const state = newGame();
    const p = you(state);
    p.gold = 10;
    applyAction(state, p.id, { type: 'toggleLock' });
    expect(applyAction(state, p.id, { type: 'reroll' }).ok).toBe(true);
    expect(p.shopLocked).toBe(true);
  });
});

describe('formation', () => {
  test('more melee than a row holds: the rest go to the next row, every cell different', () => {
    const ids = ['uranus', 'balman', 'hilman', 'frank', 'lola', 'alice', 'footman', 'knight', 'archer'];
    const cells = formation(ids);
    expect(new Set(cells).size).toBe(ids.length);
    expect(cells.every((c) => c >= 0 && c < BOARD_COLS * BOARD_ROWS)).toBe(true);
    // 8 melee: 7 on the front row, 1 on the middle row; the archer on the back row.
    const row = (c: number) => Math.floor(c / BOARD_COLS);
    expect(cells.slice(0, 8).filter((c) => row(c) === 0)).toHaveLength(7);
    expect(row(cells[8])).toBe(BOARD_ROWS - 1);
  });
});

describe('power card tiers', () => {
  test('commander wheel: two rolled rounds after I-2, same seed same tiers, each tier about a third on either roll', () => {
    const n = 3000;
    const count = [{}, {}] as Record<string, number>[];
    for (let seed = 0; seed < n; seed++) {
      const t = rollPowerTiers(seed * 7919, 'commander');
      expect(t).toHaveLength(3);
      expect(rollPowerTiers(seed * 7919, 'commander')).toEqual(t);
      t.slice(1).forEach((tier, i) => (count[i][tier!] = (count[i][tier!] ?? 0) + 1));
    }
    for (const c of count) for (const tier of ['blue', 'purple', 'gold']) expect(Math.abs(c[tier] / n - 1 / 3)).toBeLessThan(0.04);
  });

  test('the wheel: hero gives a 3g hero on the I-2 pick; early deals on I-2, I-3, I-4', () => {
    const seats = [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' }));
    const hero = createGame(3, seats, 'hero');
    while (hero.round < COMMANDER_CARD_ROUND) {
      resolveCombat(hero);
      startRound(hero);
    }
    const p = hero.players[0];
    const before = [...p.bench, ...p.board].filter((u) => u !== null).map((u) => u.uid);
    expect(applyAction(hero, p.id, { type: 'pickPower', card: p.powerOffer!.cards[0] }).ok).toBe(true);
    const fresh = [...p.bench, ...p.board].filter((u) => u !== null && !before.includes(u.uid) && !UNIT_BY_ID[u.defId].turret); // a turret power card may be on offer too
    expect(fresh).toHaveLength(1);
    expect(UNIT_BY_ID[fresh[0]!.defId].tier as number).toBe(HERO_GIFT_COSTS[0]); // I-2 gives a 3g

    const early = createGame(3, seats, 'early');
    expect(early.powerTiers).toHaveLength(3);
    const q = early.players[0];
    for (const round of EARLY_POWER_ROUNDS) {
      while (early.round < round) {
        resolveCombat(early);
        startRound(early);
      }
      expect(q.cardOffer).toBeUndefined();
      expect(applyAction(early, q.id, { type: 'pickPower', card: q.powerOffer!.cards[0] }).ok).toBe(true);
    }
    expect(q.powerCards).toHaveLength(3);
  });

  test('the wheel: gold makes every round gold; commander turns I-2 into the commander card pick', () => {
    expect(rollPowerTiers(5, 'gold')).toEqual(['gold', 'gold', 'gold']);
    expect(rollPowerTiers(5, 'economic')).toEqual(['gold', 'gold', 'gold']);
    expect(rollPowerTiers(5, 'commander')[0]).toBeNull();
    const rules = new Set(Array.from({ length: 100 }, (_, s) => rollWheel(s * 7919)));
    expect([...rules].sort()).toEqual(['blessing1', 'blessing2', 'commander', 'early', 'economic', 'gold', 'hero']);
    const seats = [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' }));
    for (const wheel of ['gold', 'commander'] as const) {
      const state = createGame(3, seats, wheel);
      while (state.round < COMMANDER_CARD_ROUND) {
        resolveCombat(state);
        startRound(state);
      }
      const [p] = state.players;
      expect(!!p.cardOffer).toBe(wheel === 'commander');
      expect(p.powerOffer?.tier).toBe(wheel === 'gold' ? 'gold' : undefined);
    }
    for (let seed = 0; seed < 20; seed++) for (const [wheel, k] of [['blessing1', 0], ['blessing2', 1]] as const) {
      const bless = createGame(seed, seats, wheel);
      expect(k ? ['purple'] : ['purple', 'gold']).toContain(bless.powerTiers![k]!);
      while (bless.round < POWER_CARD_ROUNDS[k]) {
        resolveCombat(bless);
        startRound(bless);
      }
      const p = bless.players[0];
      if (k) applyAction(bless, p.id, { type: 'pickPower', card: p.powerOffer!.cards[0] }); // I-2's, unrestricted
      expect(p.cardOffer).toBeUndefined();
      expect(p.powerOffer!.cards.length).toBeGreaterThan(0);
      expect(p.powerOffer!.cards.every((id) => (k ? SYNERGY_CARDS.includes(id) : POWER_CARDS[id].badge?.[p.powerOffer!.tier]))).toBe(true);
    }
    const eco = createGame(3, seats, 'economic');
    while (eco.round < COMMANDER_CARD_ROUND) {
      resolveCombat(eco);
      startRound(eco);
    }
    const offer = eco.players[0].powerOffer!;
    expect(offer.tier).toBe('gold');
    expect(offer.cards.length).toBeGreaterThan(0);
    expect(offer.cards.every((id) => ECONOMIC_CARDS.includes(id))).toBe(true);
  });
});

test('a knocked-out player keeps a snapshot of their lineup for the match table', () => {
  const state = createGame(5, [
    { id: 'a', name: 'A', isBot: false },
    { id: 'b', name: 'B', isBot: true },
    { id: 'c', name: 'C', isBot: true },
  ]);
  for (const p of state.players) p.commander = 'lukas';
  const a = state.players[0];
  a.board.fill(null);
  a.board[0] = { uid: 700, defId: 'fanny', star: 2 };
  a.items.push({ uid: 701, id: 'aegis', tier: 1, holder: 700 });
  a.hp = -5;
  resolveCombat(state);
  expect(a.place).not.toBeNull();
  expect(a.board.every((u) => u === null)).toBe(true); // back to the pool
  expect(a.finalLineup!.board[0]).toMatchObject({ defId: 'fanny', star: 2 });
  expect(a.finalLineup!.items.some((i) => i.holder === 700)).toBe(true);
});
