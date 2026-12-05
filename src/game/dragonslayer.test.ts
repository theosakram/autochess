import { traitsPanelHtml } from '../ui/views';
import { describe, expect, test } from 'bun:test';
import { simulateCombat } from './combat';
import { createGame } from './game';
import { DRAGONSLAYER, playerTraitCounts, playerTraits, TRAITS } from './traits';
import { fieldStats } from './inventory';
import { UNIT_BY_ID } from './units';

const SEATS = [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' }));

describe('Dragonslayer', () => {
  test('each season 8 match makes one random 1-gold and one random 5-gold hero a Dragonslayer, for everyone; season 7 none', () => {
    for (let seed = 0; seed < 10; seed++) {
      const state = createGame(seed, SEATS, 'commander', 8);
      expect(state.grants!.map((g) => [UNIT_BY_ID[g.defId].tier, g.trait])).toEqual([
        [1, 'dragonslayer'],
        [5, 'dragonslayer'],
      ]);
      for (const g of state.grants!) {
        expect(g.defId in state.pool).toBe(true);
        expect(UNIT_BY_ID[g.defId].traits).not.toContain('dragonslayer');
      }
      for (const p of state.players) expect(p.grants).toEqual(state.grants);
    }
    expect(createGame(1, SEATS).grants).toEqual([]);
  });

  test('a random member counts toward the synergy and gets the member bonus', () => {
    const state = createGame(3, SEATS, 'commander', 8);
    const p = state.players[0];
    const one = state.grants![0].defId;
    p.board = p.board.map(() => null);
    p.board[0] = { uid: 501, defId: 'marsha', star: 1 };
    p.board[1] = { uid: 502, defId: one, star: 1 };
    expect(playerTraitCounts(p).dragonslayer).toBe(2);
    const levels = playerTraits(p);
    expect(levels.dragonslayer).toBe(1);
    const stats = fieldStats(p, levels).get(502)!;
    const plain = fieldStats({ ...p, grants: [] }, {}).get(502)!;
    expect(stats.atk).toBe(Math.round(plain.atk * (1 + DRAGONSLAYER.atk[0])));
  });

  test("a Dragonslayer's kill shields and strengthens every Dragonslayer ally, stacking", () => {
    expect(TRAITS.dragonslayer.onMemberKill!(2)).toEqual({ shield: DRAGONSLAYER.shield[1], atk: DRAGONSLAYER.spree[1] });
    const state = createGame(4, SEATS, 'commander', 8);
    const [a, b] = state.players;
    a.board = a.board.map(() => null);
    b.board = b.board.map(() => null);
    a.board[2] = { uid: 601, defId: 'marsha', star: 3 };
    a.board[4] = { uid: 602, defId: state.grants![1].defId, star: 3 };
    [0, 2, 4].forEach((cell, k) => (b.board[cell] = { uid: 700 + k, defId: 'val', star: 1 }));
    const r = simulateCombat({ rng: 2 }, a, b);
    const ours = new Set(r.fighters.filter((f) => f.side === 0).map((f) => f.id));
    const sprees = r.events.filter((e) => e.type === 'buff' && e.effect === 'dragonslayer');
    expect(sprees.length).toBeGreaterThanOrEqual(2); // at least one kill, landing on both
    for (const e of sprees) expect(ours.has((e as { id: number }).id)).toBe(true);
  });
});

test("the board's synergy panel lists this match's random Dragonslayers, each opening its hero card", () => {
  const state = createGame(7, SEATS, 'commander', 8);
  const p = state.players[0];
  const html = traitsPanelHtml(p);
  for (const g of state.grants!) expect(html).toContain(`data-unit-info="${g.defId}"`);
  expect(html).toContain('This match');
  expect(traitsPanelHtml({ ...p, grants: [] })).not.toContain('This match');
});
