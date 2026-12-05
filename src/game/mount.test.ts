import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { applyAction } from './actions';
import { simulateCombat } from './combat';
import { createGame } from './game';
import { boardToGrid } from './grid';
import { mergeUnits } from './merge';
import { syncPlayer } from './sync';
import { CELLS, pairAt, saddle } from './mount';
import { boardCount } from './player';
import { fieldStats } from './inventory';
import { FROST_RIDER, playerTraitCounts, playerTraits } from './traits';
import type { Player, UnitDef } from './types';
import { UNIT_BY_ID } from './units';

// No Frost Riders yet: a stand-in rider and mount.
beforeAll(() => {
  UNIT_BY_ID.frRider = { ...UNIT_BY_ID.grok, id: 'frRider', name: 'Rider', tier: 2, traits: ['fighter'], ride: 'rider' } as UnitDef;
  UNIT_BY_ID.frMount = { ...UNIT_BY_ID.grok, id: 'frMount', name: 'Mount', tier: 3, traits: ['defender'], ride: 'mount' } as UnitDef;
});
afterAll(() => {
  delete UNIT_BY_ID.frRider;
  delete UNIT_BY_ID.frMount;
});

let uid = 900;
function setup() {
  const state = createGame(5, [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' })), 'commander', 8);
  for (const p of state.players) {
    p.board.fill(null);
    p.bench.fill(null);
    p.items = [];
  }
  return { state, a: state.players[0], b: state.players[1] };
}
const put = (slots: Player['board'], i: number, defId: string, star: 1 | 2 | 3 = 1) => (slots[i] = { uid: uid++, defId, star });
const move = (s: ReturnType<typeof setup>, from: [string, number], to: [string, number]) =>
  applyAction(s.state, 'p0', { type: 'move', from: { area: from[0] as 'board', index: from[1] }, to: { area: to[0] as 'board', index: to[1] } });

describe('riders and mounts', () => {
  test('a rider dropped on a mount climbs into its saddle: one cell, the next one stays free', () => {
    const s = setup();
    const m = put(s.a.board, 2, 'frMount');
    const r = put(s.a.bench, 0, 'frRider');
    expect(move(s, ['bench', 0], ['board', 2])).toEqual({ ok: true });
    expect([s.a.board[2], s.a.board[saddle(2)], s.a.board[3]]).toEqual([m, r, null]);
    expect(pairAt(s.a.board, 2)).toEqual([2, saddle(2)]);
    expect(pairAt(s.a.board, saddle(2))).toEqual([2, saddle(2)]);
    // A taken saddle: no second rider, and no swapping onto the pair.
    put(s.a.bench, 1, 'frRider');
    expect(move(s, ['bench', 1], ['board', 2]).ok).toBe(false);
    // Saddles aren't places of their own.
    expect(move(s, ['bench', 1], ['board', saddle(5)]).ok).toBe(false);
    // A non-rider dropped on a free mount swaps as usual.
    const g = put(s.a.bench, 2, 'grok');
    put(s.a.board, 5, 'frMount');
    expect(move(s, ['bench', 2], ['board', 5])).toEqual({ ok: true });
    expect(s.a.board[5]).toBe(g);
  });

  test('a pair stands on one cell but takes 2 board slots and counts both heroes for synergies', () => {
    const s = setup();
    put(s.a.board, 2, 'frMount');
    put(s.a.board, saddle(2), 'frRider');
    expect(boardCount(s.a)).toBe(2);
    expect(playerTraitCounts(s.a)).toMatchObject({ fighter: 1, defender: 1 });
  });

  test('dragging the pair moves both; it needs a free cell', () => {
    const s = setup();
    const m = put(s.a.board, 2, 'frMount');
    const r = put(s.a.board, saddle(2), 'frRider');
    expect(move(s, ['board', 2], ['board', 13])).toEqual({ ok: true });
    expect([s.a.board[13], s.a.board[saddle(13)], s.a.board[2], s.a.board[saddle(2)]]).toEqual([m, r, null, null]);
    put(s.a.board, 0, 'grok');
    expect(move(s, ['board', 13], ['board', 0]).ok).toBe(false);
    // To the bench: both go, into two free slots.
    expect(move(s, ['board', 13], ['bench', 4])).toEqual({ ok: true });
    expect(s.a.bench[4]).toBe(m);
    expect(s.a.bench).toContain(r);
    expect(s.a.board.slice(CELLS).every((u) => !u)).toBe(true);
  });

  test('selling the pair sells both', () => {
    const s = setup();
    put(s.a.board, 2, 'frMount');
    put(s.a.board, saddle(2), 'frRider');
    const gold = s.a.gold;
    expect(applyAction(s.state, 'p0', { type: 'sell', from: { area: 'board', index: 2 } })).toEqual({ ok: true });
    expect([s.a.board[2], s.a.board[saddle(2)]]).toEqual([null, null]);
    expect(s.a.gold).toBe(gold + 5);
  });

  test('the X: the rider steps off to the bench, or with a full bench to a free board cell', () => {
    const s = setup();
    put(s.a.board, 0, 'frMount');
    const r = put(s.a.board, saddle(0), 'frRider');
    expect(applyAction(s.state, 'p0', { type: 'dismount', unit: r.uid })).toEqual({ ok: true });
    expect([s.a.board[saddle(0)], s.a.bench[0]]).toEqual([null, r]);
    s.a.board[saddle(0)] = r;
    s.a.bench[0] = null;
    for (let i = 0; i < s.a.bench.length; i++) put(s.a.bench, i, 'grok');
    expect(applyAction(s.state, 'p0', { type: 'dismount', unit: r.uid })).toEqual({ ok: true });
    expect(s.a.board.indexOf(r)).toBe(1);
    expect(applyAction(s.state, 'p0', { type: 'dismount', unit: r.uid }).ok).toBe(false); // not riding now
  });

  test('a rider whose mount leaves (merged away, ...) steps off on the next sync', () => {
    const s = setup();
    put(s.a.board, 0, 'frMount');
    const r = put(s.a.board, saddle(0), 'frRider');
    s.a.board[0] = null;
    syncPlayer(s.state, s.a); // every action ends in one
    expect(s.a.board[saddle(0)]).toBeNull();
    expect(s.a.bench).toContain(r);
  });

  test('stars up while riding: the mounted copy is the one kept, so the pair stays', () => {
    const s = setup();
    put(s.a.board, 0, 'frRider'); // an earlier board copy, not riding
    put(s.a.board, 2, 'frMount', 2);
    const r = put(s.a.board, saddle(2), 'frRider');
    put(s.a.bench, 0, 'frRider');
    mergeUnits(s.a, 'frRider');
    expect(s.a.board[saddle(2)]).toBe(r);
    expect(r.star).toBe(2);
    expect(s.a.board[0]).toBeNull();
    expect(pairAt(s.a.board, 2)).toEqual([2, saddle(2)]);
  });

  test("in a fight the pair is one fighter: the rider, on the mount's cell, carrying its mount", () => {
    const s = setup();
    put(s.a.board, 2, 'frMount', 2);
    put(s.a.board, saddle(2), 'frRider', 3);
    put(s.b.board, 3, 'grok');
    const r = simulateCombat({ rng: 1 }, s.a, s.b);
    const mine = r.fighters.filter((f) => f.side === 0);
    expect(mine.map((f) => [f.defId, f.star, f.mount])).toEqual([['frRider', 3, { defId: 'frMount', star: 2 }]]);
    expect({ x: mine[0].x, y: mine[0].y }).toEqual(boardToGrid(0, 2));
  });

  test("Frost Rider: +attack speed for members; a riding rider adds 30/60/90% of its mount's attack and magic attack", () => {
    const s = setup();
    for (const id of ['frRider', 'frMount']) UNIT_BY_ID[id].traits = ['frostrider'];
    try {
      put(s.a.board, 2, 'frMount');
      const rider = put(s.a.board, saddle(2), 'frRider');
      const levels = playerTraits(s.a);
      expect(levels.frostrider).toBe(1);
      const paired = fieldStats(s.a, levels).get(rider.uid)!;
      const mount = fieldStats(s.a, levels).get(s.a.board[2]!.uid)!;
      s.a.board[4] = rider;
      s.a.board[saddle(2)] = null;
      const alone = fieldStats(s.a, levels).get(rider.uid)!;
      expect(paired.atk - alone.atk).toBe(Math.round(mount.atk * FROST_RIDER.inherit[0]));
      expect(paired.ap - alone.ap).toBe(Math.round(mount.ap * FROST_RIDER.inherit[0]));
      expect(paired.hp - alone.hp).toBe(Math.round(mount.hp * FROST_RIDER.hp));
      expect(alone.attackSpeed).toBeCloseTo(1 + FROST_RIDER.attackSpeed[0]);
    } finally {
      UNIT_BY_ID.frRider.traits = ['fighter'];
      UNIT_BY_ID.frMount.traits = ['defender'];
    }
  });
});
