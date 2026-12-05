import { expect, test } from 'bun:test';
import { simulateCombat } from './combat';
import { createGame } from './game';
import { fieldStats } from './inventory';
import { FAIRY_TAIL, playerTraits, TRAITS } from './traits';
import { UNIT_BY_ID } from './units';

test('Fairy Tail: members deal more damage and get armor and magic resist; their attacks mark enemies up to the max', () => {
  expect(TRAITS.fairytail.seasons).toEqual([8]);
  // shortcut: no Fairy Tail heroes yet; stand-ins (Val's body, Fairy Tail only) for this test, put back after.
  const ids = ['ft1', 'ft2', 'ft3', 'ft4'];
  for (const id of ids) UNIT_BY_ID[id] = { ...UNIT_BY_ID.val, id, name: id, traits: ['fairytail'], seasons: [8], markKind: id }; // each its own kind
  try {
    for (const [n, level] of [[2, 1], [4, 2]] as const) {
      const state = createGame(n, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
      const [a, b] = state.players;
      a.board = a.board.map(() => null);
      b.board = b.board.map(() => null);
      ids.slice(0, n).forEach((id, k) => (a.board[k] = { uid: 400 + k, defId: id, star: 1 }));
      b.board[3] = { uid: 450, defId: 'grok', star: 3 };
      const levels = playerTraits(a);
      expect(levels.fairytail).toBe(level);
      const stats = fieldStats(a, levels).get(400)!;
      const plain = fieldStats(a, {}).get(400)!;
      expect(stats.damageAmp - plain.damageAmp).toBeCloseTo(FAIRY_TAIL.damage[level - 1]);
      expect(stats.armor - plain.armor).toBe(FAIRY_TAIL.defense[level - 1]);
      expect(stats.mr - plain.mr).toBe(FAIRY_TAIL.defense[level - 1]);
      const r = simulateCombat({ rng: 1 }, a, b);
      const marks = r.events.filter((e) => e.type === 'mark' && e.effect === 'fairytail').map((e) => (e as { count: number }).count);
      expect(marks).toEqual(Array.from({ length: Math.min(n, FAIRY_TAIL.maxMarks[level - 1]) }, (_, i) => i + 1)); // one kind at a time, each once
    }
  } finally {
    for (const id of ids) delete UNIT_BY_ID[id];
  }
});

test('Fairy Tail at 10: every 1s, ice then fire in turn on every enemy; ice freezes 0.5s and deals 10% max HP, fire 20%, true damage', () => {
  const ids = Array.from({ length: 10 }, (_, i) => `ftx${i}`);
  for (const id of ids) UNIT_BY_ID[id] = { ...UNIT_BY_ID.val, id, name: id, traits: ['fairytail'], seasons: [8] };
  try {
    const state = createGame(3, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
    const [a, b] = state.players;
    a.board = a.board.map(() => null);
    b.board = b.board.map(() => null);
    ids.forEach((id, k) => (a.board[k + 7] = { uid: 300 + k, defId: id, star: 1 }));
    b.board[3] = { uid: 350, defId: 'agus', star: 3 }; // a big target that lives a while
    expect(playerTraits(a).fairytail).toBe(4);
    expect(TRAITS.fairytail.breakpoints).toEqual([2, 4, 6, 10]);
    const r = simulateCombat({ rng: 1 }, a, b);
    const target = r.fighters.find((f) => f.side === 1)!;
    const rain = r.events.filter((e) => e.type === 'effect' && (e.effect === 'fairyIce' || e.effect === 'fairyFire')) as { t: number; effect: string; damage: number }[];
    expect(rain.length).toBeGreaterThanOrEqual(2);
    rain.forEach((e, i) => {
      expect(e.t).toBe((i + 1) * 10);
      expect(e.effect).toBe(i % 2 === 0 ? 'fairyIce' : 'fairyFire');
    });
    expect(rain[0].damage).toBe(Math.round(target.maxHp * FAIRY_TAIL.storm.iceHp));
    expect(rain[1].damage).toBe(Math.round(target.maxHp * FAIRY_TAIL.storm.fireHp));
    expect(r.events.some((e) => e.type === 'stun' && e.id === target.id && e.t === 10)).toBe(true);
  } finally {
    for (const id of ids) delete UNIT_BY_ID[id];
  }
});

test("in a fight, Wendy's wind marks and another hero's marks share the max, and she casts", () => {
  UNIT_BY_ID.ftmate = { ...UNIT_BY_ID.val, id: 'ftmate', name: 'ftmate', traits: ['fairytail'], seasons: [8] };
  try {
    const state = createGame(4, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
    const [a, b] = state.players;
    a.board = a.board.map(() => null);
    b.board = b.board.map(() => null);
    a.board[2] = { uid: 200, defId: 'wendy', star: 3 };
    a.board[4] = { uid: 201, defId: 'ftmate', star: 3 };
    b.board[3] = { uid: 250, defId: 'agus', star: 3 };
    const r = simulateCombat({ rng: 1 }, a, b);
    const counts = r.events.filter((e) => e.type === 'mark' && e.effect === 'fairytail').map((e) => (e as { count: number }).count);
    expect(Math.max(...counts)).toBe(FAIRY_TAIL.maxMarks[0]); // 2 heroes: level 1, max 2 across both kinds
    const wendy = r.fighters.find((f) => f.defId === 'wendy')!.id;
    expect(r.events.some((e) => e.type === 'effect' && e.effect === 'skygale' && e.by === wendy) || r.events.some((e) => e.type === 'cast' && e.id === wendy)).toBe(true);
  } finally {
    delete UNIT_BY_ID.ftmate;
  }
});

test('each kind of mark lands on an enemy only once', () => {
  UNIT_BY_ID.ftsame = { ...UNIT_BY_ID.val, id: 'ftsame', name: 'ftsame', traits: ['fairytail'], seasons: [8], markKind: 'same' };
  UNIT_BY_ID.ftsame2 = { ...UNIT_BY_ID.val, id: 'ftsame2', name: 'ftsame2', traits: ['fairytail'], seasons: [8], markKind: 'same' };
  try {
    const state = createGame(5, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
    const [a, b] = state.players;
    a.board = a.board.map(() => null);
    b.board = b.board.map(() => null);
    a.board[2] = { uid: 210, defId: 'ftsame', star: 3 };
    a.board[4] = { uid: 211, defId: 'ftsame2', star: 3 };
    b.board[3] = { uid: 260, defId: 'agus', star: 3 };
    const r = simulateCombat({ rng: 1 }, a, b);
    expect(r.events.filter((e) => e.type === 'mark' && e.effect === 'fairytail').map((e) => (e as { count: number }).count)).toEqual([1]); // max is 2, but one kind
  } finally {
    delete UNIT_BY_ID.ftsame;
    delete UNIT_BY_ID.ftsame2;
  }
});
