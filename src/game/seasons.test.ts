import { describe, expect, test } from 'bun:test';
import { createGame, isGameOver, resolveCombat, startRound } from './game';
import { rewardOptions } from './sync';
import { CURRENT_SEASON, traitInSeason, traitSeasons, unitInSeason, unitSeasons } from './seasons';
import { orbTraits, TRAITS } from './traits';
import { UNIT_BY_ID } from './units';

const SEATS = [0, 1].map((i) => ({ id: `p${i}`, name: `P${i}`, isBot: false, commander: 'lukas' }));

test('defaults: heroes and factions are season 7, roles are in every season', () => {
  expect(unitSeasons({})).toEqual([7]);
  expect(traitSeasons({ kind: 'faction' })).toEqual([7]);
  expect(traitSeasons({ kind: 'role' })).toEqual([7, 8]);
  expect(traitSeasons({ kind: 'role', seasons: [8] })).toEqual([8]);
});

test("a match's pool holds only its season's heroes", () => {
  for (const season of [7, 8] as const) {
    const state = createGame(1, SEATS, 'commander', season);
    expect(state.season).toBe(season);
    for (const id of Object.keys(state.pool)) expect(unitInSeason(UNIT_BY_ID[id], season)).toBe(true);
  }
  expect(createGame(1, SEATS).season).toBe(CURRENT_SEASON);
  // Every role is in season 8 too; of the factions, Necromancer, Mooneater, Mistbender, Dragonslayer, Cult of Fire, Titan and Fairy Tail so far.
  const s8 = ['necromancer', 'mooneater', 'mistbender', 'dragonslayer', 'cultoffire', 'titan', 'fairytail', 'dawnbreaker', 'spectre', 'frostrider'];
  for (const t of Object.values(TRAITS)) expect(traitSeasons(t).includes(8)).toBe(t.kind === 'role' || s8.includes(t.id));
  expect(traitSeasons(TRAITS.dragonslayer)).toEqual([8]); // in Storyweaver's place
  expect(traitSeasons(TRAITS.storyweaver)).toEqual([7]);
  // Mooneater, Mistbender and Cult of Fire carry over whole: the same heroes in both seasons.
  for (const id of ['mooneater', 'mistbender', 'cultoffire'])
    for (const u of Object.values(UNIT_BY_ID).filter((u) => u.traits.includes(id) && u.shop !== false)) expect(unitSeasons(u)).toEqual([7, 8]); // not commander pieces (Johnnies, Turrets)
});

test("season 8's Necromancer keeps only Moscow, Gatotkaca and Gadjah Mada as Plane Wanderers", () => {
  expect(rewardOptions(createGame(1, SEATS, 'commander', 7), 'necromancer')).toHaveLength(8);
  expect(rewardOptions(createGame(1, SEATS, 'commander', 8), 'necromancer').sort()).toEqual(['gadjahmada8', 'gatotkaca', 'moscow']);
});

describe('a season 8 match', () => {
  test('bots play it to the end; every hero anyone holds is a season 8 one, and orb rewards are season 8 traits', () => {
    for (const wheel of ['commander', 'gold', 'hero'] as const) {
      const st = createGame(8, Array.from({ length: 8 }, (_, i) => ({ id: `b${i}`, name: '', isBot: true, botLevel: 'normal' as const })), wheel, 8);
      while (!isGameOver(st) && st.round < 100) {
        resolveCombat(st);
        if (isGameOver(st)) break;
        startRound(st);
        for (const p of st.players)
          for (const u of [...p.board, ...p.bench]) {
            const def = u && UNIT_BY_ID[u.defId];
            if (def && def.shop !== false) expect([def.id, unitInSeason(def, 8)]).toEqual([def.id, true]);
          }
      }
      expect(isGameOver(st)).toBe(true);
    }
    expect(orbTraits(8).every((id) => traitInSeason(TRAITS[id], 8))).toBe(true);
    expect(orbTraits(8)).toContain('frostrider');
  }, 30000); // three whole bot games
});
