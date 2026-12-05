import { expect, test } from 'bun:test';
import { simulateCombat } from './combat';
import { BOARD_COLS, BOARD_ROWS } from './config';
import { createGame } from './game';
import { fieldStats, mechaParts } from './inventory';
import { UNIT_BY_ID } from './units';
import { MECHA_PARTS, mechaLenders, playerTraits, TITAN, TRAITS, traitTiles } from './traits';

const titanIds = new Set(['a', 'b', 'c']);
const run = (board: ({ defId: string } | null)[], cell: number) => mechaLenders(1, board, cell, (id) => titanIds.has(id));

test('Titan: the platform is the middle of the back row, at every level; season 8 only', () => {
  expect(TITAN.platform).toBe((BOARD_ROWS - 1) * BOARD_COLS + 3);
  expect([...traitTiles({ titan: 4 })]).toEqual([]); // at 10 everyone is one: no platform
  for (const level of [1, 2, 3]) expect([...traitTiles({ titan: level })]).toEqual([[TITAN.platform, 'titan']]);
  expect(TRAITS.titan.seasons).toEqual([8]);
});

test('the super mecha takes the part of each fielded mecha type, its own included; nobody else does', () => {
  const board: ({ defId: string } | null)[] = Array(BOARD_COLS * BOARD_ROWS).fill(null);
  board[TITAN.platform] = { defId: 'a' };
  board[0] = { defId: 'b' };
  board[1] = { defId: 'b' }; // a second copy lends nothing more
  board[2] = { defId: 'c' };
  board[3] = { defId: 'x' }; // not a mecha
  board[4] = { defId: 'a' }; // another copy of the pilot itself
  expect(run(board, TITAN.platform)).toEqual(['b', 'c', 'a']);
  expect(run(board, 0)).toEqual([]); // off the platform
  board[TITAN.platform] = { defId: 'x' };
  expect(run(board, TITAN.platform)).toEqual([]); // a non-mecha on the platform
});

test('Titan bonuses: off the platform +damage; the super mecha more damage and less damage taken', () => {
  for (const level of [1, 2, 3]) {
    const mods = (cell: number) => TRAITS.titan.mods({ level, member: true, cell, chosen: false, stacks: 0, leader: false });
    expect(mods(0)).toEqual([{ stat: 'damageAmp', add: TITAN.damage[level - 1] }]);
    expect(mods(TITAN.platform)).toEqual([
      { stat: 'damageAmp', add: TITAN.superDamage[level - 1] },
      { stat: 'damageTaken', add: -TITAN.superGuard[level - 1] },
    ]);
    expect(TRAITS.titan.mods({ level, member: false, cell: TITAN.platform, chosen: false, stacks: 0, leader: false })).toEqual([]);
  }
});

test('Titan at 10: every Titan is a super mecha, with +45% attack and magic attack and +300% max HP', () => {
  expect(TRAITS.titan.breakpoints).toEqual([2, 4, 6, 10]);
  for (const cell of [0, TITAN.platform])
    expect(TRAITS.titan.mods({ level: 4, member: true, cell, chosen: false, stacks: 0, leader: false })).toEqual([
      { stat: 'damageAmp', add: TITAN.superDamage[3] },
      { stat: 'damageTaken', add: -TITAN.superGuard[3] },
      { stat: 'atk', pct: 0.45 },
      { stat: 'ap', pct: 0.45 },
      { stat: 'hp', pct: 3 },
    ]);
  // Each takes every Titan type's part, its own included.
  const board: ({ defId: string } | null)[] = Array(BOARD_COLS * BOARD_ROWS).fill(null);
  board[0] = { defId: 'a' };
  board[1] = { defId: 'b' };
  board[2] = { defId: 'c' };
  expect(mechaLenders(4, board, 0, (id) => titanIds.has(id))).toEqual(['a', 'b', 'c']);
});

test('the parts in a fight: Grok stuns around, Pharah follows up, Agus cheats death, Balman executes, Hellcat deters, Bruno amps skills', () => {
  // shortcut: the Titan heroes don't exist yet; stand-ins (Val's body, Titan only) for this test, removed after.
  const ids = ['grok', 'hellcat', 'bruno', 'pharah', 'agus', 'balman8'];
  const had = Object.fromEntries([...ids, 'pilot'].map((id) => [id, UNIT_BY_ID[id]]));
  for (const id of [...ids, 'pilot']) UNIT_BY_ID[id] = { ...UNIT_BY_ID.val, id, name: id, traits: ['titan'], seasons: [8] };
  try {
    const state = createGame(5, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
    const [a, b] = state.players;
    a.board = a.board.map(() => null);
    b.board = b.board.map(() => null);
    a.board[TITAN.platform] = { uid: 900, defId: 'pilot', star: 3 };
    ids.forEach((id, k) => (a.board[k] = { uid: 901 + k, defId: id, star: 1 }));
    for (let k = 0; k < 7; k++) b.board[k] = { uid: 950 + k, defId: 'marsha', star: 3 };
    const levels = playerTraits(a);
    expect(levels.titan).toBe(3);
    const pilot = mechaParts(a, levels, TITAN.platform);
    expect(pilot).toEqual(ids.map((id) => MECHA_PARTS[id]));
    expect(mechaParts(a, levels, 0)).toEqual([]); // off the platform
    // Bruno's part is stats: the pilot's skill amp.
    expect(fieldStats(a, levels).get(900)!.skillAmp).toBeCloseTo(fieldStats(a, levels).get(901)!.skillAmp + 1); // +100%, added
    const r = simulateCombat({ rng: 3 }, a, b);
    const pilotId = r.fighters.find((f) => f.side === 0 && f.defId === 'pilot')!.id;
    const fx = (effect: string) => r.events.filter((e) => e.type === 'effect' && e.effect === effect && (e as { by: number }).by === pilotId);
    // Hellcat's part: enemies that hit it carry its Deter.
    expect(r.events.some((e) => e.type === 'buff' && e.effect === 'hellcatDeter' && e.by === pilotId)).toBe(true);
    for (const effect of ['mechaQuake', 'mechaVolley', 'mechaUndying']) expect([effect, fx(effect).length > 0]).toEqual([effect, true]);
    // An execute needs a hit that leaves an enemy low but alive: some fights have one.
    const executes = [1, 2, 3, 4, 5, 6].filter((rng) => {
      const fight = simulateCombat({ rng }, a, b);
      const id = fight.fighters.find((f) => f.side === 0 && f.defId === 'pilot')!.id;
      return fight.events.some((e) => e.type === 'effect' && e.effect === 'mechaExecute' && e.by === id);
    });
    expect(executes.length).toBeGreaterThan(0);
    expect(fx('mechaUndying').length).toBe(1); // once a fight
    for (const e of fx('mechaQuake')) expect((e as { damage: number }).damage).toBe(0);
  } finally {
    for (const [id, def] of Object.entries(had)) def ? (UNIT_BY_ID[id] = def) : delete UNIT_BY_ID[id];
  }
});

test("Balman's spin: never walks or basic-attacks; dashes to the crowd and spins, every hit a full attack that fills mana", () => {
  const state = createGame(6, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
  const [a, b] = state.players;
  a.board = a.board.map(() => null);
  b.board = b.board.map(() => null);
  a.board[TITAN.platform] = { uid: 800, defId: 'balman8', star: 2 };
  [0, 1, 2].forEach((cell, k) => (b.board[cell] = { uid: 810 + k, defId: 'val', star: 1 }));
  const r = simulateCombat({ rng: 1 }, a, b);
  const me = r.fighters.find((f) => f.defId === 'balman8')!.id;
  const mine = r.events.filter((e) => 'id' in e && e.id === me);
  expect(mine.some((e) => e.type === 'move')).toBe(false); // never walks
  expect(mine.some((e) => e.type === 'dash')).toBe(true); // dashes instead
  const swings = r.events.filter((e) => e.type === 'attack' && e.id === me);
  expect(swings.length).toBeGreaterThan(0);
  expect(r.events.some((e) => e.type === 'effect' && e.effect === 'mechawhirl' && e.by === me)).toBe(true); // the smash: mana filled
});

test("Grok's passive: the allies directly left and right get +6 armor and magic resist for the fight; nobody else", () => {
  const state = createGame(7, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
  const [a, b] = state.players;
  a.board = a.board.map(() => null);
  b.board = b.board.map(() => null);
  a.board[3] = { uid: 700, defId: 'grok', star: 1 };
  a.board[2] = { uid: 701, defId: 'val', star: 1 };
  a.board[4] = { uid: 702, defId: 'val', star: 1 };
  a.board[10] = { uid: 703, defId: 'val', star: 1 }; // behind it: not beside
  b.board[3] = { uid: 750, defId: 'val', star: 1 };
  const r = simulateCombat({ rng: 1 }, a, b);
  const grok = r.fighters.find((f) => f.defId === 'grok')!.id;
  const guarded = r.events.filter((e) => e.type === 'buff' && e.effect === 'ironknuckleGuard' && e.by === grok).map((e) => (e as { id: number }).id);
  const beside = r.fighters.filter((f) => f.side === 0 && f.defId === 'val' && f.y === r.fighters.find((g) => g.id === grok)!.y).map((f) => f.id);
  expect(guarded.sort()).toEqual(beside.sort());
  expect(guarded.length).toBe(2);
});

test("Agus's passive: the first lethal hit leaves it at 1 HP, it can't die for 1s and attacks 40% faster for 3s; once a fight", () => {
  const state = createGame(8, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
  const [a, b] = state.players;
  a.board = a.board.map(() => null);
  b.board = b.board.map(() => null);
  a.board[3] = { uid: 600, defId: 'agus', star: 1 };
  for (let k = 0; k < 7; k++) b.board[k] = { uid: 650 + k, defId: 'marsha', star: 3 };
  const r = simulateCombat({ rng: 1 }, a, b);
  const agus = r.fighters.find((f) => f.defId === 'agus')!.id;
  const saved = r.events.filter((e) => e.type === 'effect' && e.effect === 'mechaUndying' && e.by === agus);
  expect(saved.length).toBe(1);
  const at = saved[0].t;
  expect(r.events.some((e) => e.type === 'buff' && e.effect === 'mechaUndying' && e.id === agus && e.until === at + 30)).toBe(true);
  const death = r.events.find((e) => e.type === 'death' && e.id === agus);
  expect(death && death.t >= at + 10).toBe(true); // not before its second is up
});

test('Balman as the super mecha keeps his own execute and gets Grok\'s stun too; Grok off the platform gets neither', () => {
  const state = createGame(9, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
  const p = state.players[0];
  p.board = p.board.map(() => null);
  p.board[TITAN.platform] = { uid: 500, defId: 'balman8', star: 1 };
  p.board[0] = { uid: 501, defId: 'grok', star: 1 };
  const levels = playerTraits(p);
  expect(levels.titan).toBe(1);
  expect(mechaParts(p, levels, TITAN.platform)).toEqual([MECHA_PARTS.grok, MECHA_PARTS.balman8]); // board order
  expect(mechaParts(p, levels, 0)).toEqual([]);
});

test("Valar's passive: the allies directly left and right get +10% attack and magic attack for the fight", () => {
  const state = createGame(10, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
  const [a, b] = state.players;
  a.board = a.board.map(() => null);
  b.board = b.board.map(() => null);
  a.board[17] = { uid: 720, defId: 'valar', star: 1 };
  a.board[16] = { uid: 721, defId: 'grok', star: 1 };
  a.board[18] = { uid: 722, defId: 'grok', star: 2 };
  a.board[10] = { uid: 723, defId: 'grok', star: 1 }; // in front: not beside
  b.board[3] = { uid: 770, defId: 'val', star: 1 };
  const r = simulateCombat({ rng: 1 }, a, b);
  const valar = r.fighters.find((f) => f.defId === 'valar')!;
  const rallied = r.events.filter((e) => e.type === 'buff' && e.effect === 'dragonfireballRally' && e.by === valar.id).map((e) => (e as { id: number }).id);
  const beside = r.fighters.filter((f) => f.side === 0 && f.defId === 'grok' && f.y === valar.y).map((f) => f.id);
  expect(rallied.sort()).toEqual(beside.sort());
  expect(rallied.length).toBe(2);
});

test("Lung's leap: untargetable for a while, enemies let go of him and can't hurt him, yet he keeps attacking", () => {
  const state = createGame(11, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
  const [a, b] = state.players;
  a.board = a.board.map(() => null);
  b.board = b.board.map(() => null);
  // 3 stars: 1.5s untargetable, longer than one attack (13 ticks); 3-star Groks outlast the leap.
  a.board[3] = { uid: 730, defId: 'lung', star: 3 };
  b.board[3] = { uid: 780, defId: 'grok', star: 3 };
  b.board[4] = { uid: 781, defId: 'grok', star: 3 };
  const r = simulateCombat({ rng: 1 }, a, b);
  const lung = r.fighters.find((f) => f.defId === 'lung')!;
  const cloak = r.events.find((e) => e.type === 'buff' && e.effect === 'untargetable' && e.id === lung.id) as { t: number; until: number } | undefined;
  expect(cloak).toBeDefined();
  const hurt = r.events.filter((e) => e.type === 'attack' && (e as { target?: number }).target === lung.id && e.t > cloak!.t && e.t < cloak!.until);
  expect(hurt).toEqual([]);
  const swings = r.events.filter((e) => e.type === 'attack' && (e as { id: number }).id === lung.id && e.t > cloak!.t && e.t < cloak!.until);
  expect(swings.length).toBeGreaterThan(0);
});

test("Jawbreaker's passive: the fight starts with a shield on it and the allies directly beside it", () => {
  const state = createGame(12, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
  const [a, b] = state.players;
  a.board = a.board.map(() => null);
  b.board = b.board.map(() => null);
  a.board[17] = { uid: 740, defId: 'jawbreaker', star: 2 };
  a.board[16] = { uid: 741, defId: 'grok', star: 1 };
  a.board[18] = { uid: 742, defId: 'grok', star: 1 };
  a.board[10] = { uid: 743, defId: 'grok', star: 1 }; // in front: not beside
  b.board[3] = { uid: 790, defId: 'grok', star: 1 };
  const r = simulateCombat({ rng: 1 }, a, b);
  const jaw = r.fighters.find((f) => f.defId === 'jawbreaker')!;
  const shielded = r.events.filter((e) => e.type === 'shield' && e.t === 0 && (e as { amount: number }).amount === 500).map((e) => (e as { id: number }).id);
  const expected = r.fighters.filter((f) => f.side === 0 && f.y === jaw.y).map((f) => f.id);
  expect(shielded.sort()).toEqual(expected.sort());
  expect(shielded.length).toBe(3);
});
